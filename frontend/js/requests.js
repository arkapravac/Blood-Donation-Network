// Blood Request Module
const Requests = {
    // Load requests from API
    async loadRequests(filters = {}) {
      try {
        let endpoint = API_CONFIG.ENDPOINTS.REQUESTS;
        
        if (filters.urgentOnly) {
          endpoint = API_CONFIG.ENDPOINTS.REQUESTS_URGENT;
        }
        
        const requests = await API.get(endpoint);
        this.renderRequests(requests, filters);
        
        // Update count
        const countEl = document.getElementById('urgentRequestsCount');
        if (countEl) countEl.textContent = requests.filter(r => r.urgency !== 'normal').length;
        
      } catch (error) {
        console.error('Error loading requests:', error);
        Utils.showAlert('Failed to load requests', 'error');
      }
    },
  
    // Render requests to DOM
    renderRequests(requests, filters = {}) {
      const container = document.getElementById('requestsList');
      if (!container) return;
  
      // Apply filters
      let filtered = requests;
      if (filters.urgency) {
        filtered = filtered.filter(r => r.urgency === filters.urgency);
      }
      if (filters.bloodGroup) {
        filtered = filtered.filter(r => r.bloodGroup === filters.bloodGroup);
      }
      if (filters.status) {
        filtered = filtered.filter(r => r.status === filters.status);
      }
  
      if (filtered.length === 0) {
        container.innerHTML = '<div class="text-center py-8 text-gray-500">No requests found</div>';
        return;
      }
  
      container.innerHTML = filtered.map(req => `
        <div class="bg-white p-6 rounded-lg shadow-md card-hover border-l-4 ${
          req.urgency === 'critical' ? 'border-red-500' :
          req.urgency === 'urgent' ? 'border-orange-500' : 'border-blue-500'
        }">
          <div class="flex justify-between items-start mb-3">
            <div>
              <h3 class="font-bold text-lg text-gray-900">${req.patientName}</h3>
              <p class="text-gray-600 text-sm">${req.location?.address || 'Location not specified'}</p>
            </div>
            <div class="text-right">
              <span class="${Utils.getBloodTypeClass(req.bloodGroup)} blood-type-badge">
                ${req.bloodGroup}
              </span>
              <p class="text-sm text-gray-500 mt-1">${req.units} unit${req.units > 1 ? 's' : ''}</p>
            </div>
          </div>
          
          <div class="flex items-center gap-2 mb-4">
            <span class="px-2 py-1 text-xs rounded ${
              req.urgency === 'critical' ? 'bg-red-100 text-red-800' :
              req.urgency === 'urgent' ? 'bg-orange-100 text-orange-800' : 'bg-blue-100 text-blue-800'
            }">
              ${req.urgency.toUpperCase()}
            </span>
            <span class="px-2 py-1 text-xs rounded ${
              req.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
              req.status === 'fulfilled' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
            }">
              ${req.status}
            </span>
            ${req.timeRemaining ? `<span class="text-xs text-gray-500">⏰ ${Math.ceil(req.timeRemaining / 3600000)}h left</span>` : ''}
          </div>
          
          ${req.reason ? `<p class="text-gray-600 text-sm mb-4">${req.reason}</p>` : ''}
          
          <div class="flex items-center justify-between text-sm text-gray-500 mb-4">
            <span>Posted: ${Utils.formatDate(req.createdAt)}</span>
            <span>By: ${req.requester?.name || 'Anonymous'}</span>
          </div>
          
          ${req.status === 'pending' ? `
            <div class="flex gap-2">
              <a href="tel:${req.contactPhone}" class="flex-1 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 text-center text-sm">
                📞 Contact
              </a>
              <button onclick="Requests.respond('${req._id}')" class="flex-1 px-4 py-2 border border-blue-600 text-blue-600 rounded hover:bg-blue-50 text-sm">
                I Can Help
              </button>
            </div>
          ` : `<p class="text-sm text-gray-500 text-center">This request has been ${req.status}</p>`}
        </div>
      `).join('');
    },
  
    // Create new request
    async createRequest(data) {
      try {
        const request = await API.post(API_CONFIG.ENDPOINTS.REQUESTS, {
          ...data,
          location: {
            coordinates: [data.lng || 88.3639, data.lat || 22.5726], // Default coordinates
            address: data.location
          }
        });
        
        Utils.showAlert('Request submitted successfully!', 'success');
        return request;
      } catch (error) {
        Utils.showAlert(error.message || 'Failed to submit request', 'error');
        throw error;
      }
    },
  
    // Respond to request
    respond(requestId) {
      Utils.showAlert('Thank you for offering to help! The requester will be notified.', 'success');
      // In production: API call to mark interest
    }
  };
  
  // Initialize on page load
  document.addEventListener('DOMContentLoaded', () => {
    // Load requests if on requests page
    if (document.getElementById('requestsList')) {
      Requests.loadRequests();
      
      // Filter handlers
      document.getElementById('urgencyFilter')?.addEventListener('change', applyFilters);
      document.getElementById('bloodGroupFilter')?.addEventListener('change', applyFilters);
      document.getElementById('statusFilter')?.addEventListener('change', applyFilters);
    }
    
    // New request button
    const newRequestBtn = document.getElementById('newRequestBtn');
    const requestModal = document.getElementById('requestModal');
    
    if (newRequestBtn && requestModal) {
      newRequestBtn.addEventListener('click', () => {
        requestModal.classList.remove('hidden');
      });
      
      document.getElementById('cancelRequestBtn')?.addEventListener('click', () => {
        requestModal.classList.add('hidden');
      });
      
      // Close modal on outside click
      requestModal.addEventListener('click', (e) => {
        if (e.target === requestModal) {
          requestModal.classList.add('hidden');
        }
      });
    }
    
    // Request form submission
    const requestForm = document.getElementById('requestForm');
    if (requestForm) {
      requestForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const submitBtn = e.target.querySelector('button[type="submit"]');
        const originalText = Utils.showLoading(submitBtn);
        
        try {
          await Requests.createRequest({
            patientName: document.getElementById('patientName').value,
            bloodGroup: document.getElementById('bloodGroup').value,
            units: parseInt(document.getElementById('units').value),
            urgency: document.getElementById('urgency').value,
            contactPhone: document.getElementById('contactPhone').value,
            location: document.getElementById('location').value,
            reason: document.getElementById('reason').value
          });
          
          requestModal.classList.add('hidden');
          requestForm.reset();
          Requests.loadRequests(); // Refresh list
          
        } catch (error) {
          // Error already shown by createRequest
        } finally {
          Utils.hideLoading(submitBtn, originalText);
        }
      });
    }
    
    // Apply filters function
    function applyFilters() {
      Requests.loadRequests({
        urgency: document.getElementById('urgencyFilter')?.value,
        bloodGroup: document.getElementById('bloodGroupFilter')?.value,
        status: document.getElementById('statusFilter')?.value
      });
    }
  });