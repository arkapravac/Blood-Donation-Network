// Blood Bank Module
const BloodBank = {
    map: null,
    markers: [],
    userLocation: null,
  
    // Initialize map
    initMap(containerId = 'map') {
      if (this.map) this.map.remove();
      
      this.map = L.map(containerId).setView([22.5726, 88.3639], 12); // Default: Kolkata
      
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
      }).addTo(this.map);
  
      // Try to get user location
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            this.userLocation = [position.coords.latitude, position.coords.longitude];
            this.map.setView(this.userLocation, 13);
            
            // Add user marker
            L.marker(this.userLocation, {
              icon: L.divIcon({
                className: 'bg-blue-500 rounded-full w-4 h-4 border-2 border-white',
                iconSize: [16, 16]
              })
            }).addTo(this.map).bindPopup('You are here');
          },
          (error) => console.log('Location error:', error)
        );
      }
    },
  
    // Load blood banks from API
    async loadBloodBanks(filters = {}) {
      try {
        let endpoint = API_CONFIG.ENDPOINTS.BLOOD_BANKS;
        
        // Add nearby filter if location available
        if (filters.lat && filters.lng) {
          endpoint = `${API_CONFIG.ENDPOINTS.BLOOD_BANKS_NEARBY}?lat=${filters.lat}&lng=${filters.lng}&maxDist=${filters.maxDist || 50000}`;
        }
        
        const banks = await API.get(endpoint);
        this.renderBloodBanks(banks, filters.bloodGroup);
        this.addMarkersToMap(banks);
        
        // Update count
        const countEl = document.getElementById('nearbyBanksCount');
        if (countEl) countEl.textContent = banks.length;
        
      } catch (error) {
        console.error('Error loading blood banks:', error);
        Utils.showAlert('Failed to load blood banks', 'error');
      }
    },
  
    // Render blood banks to DOM
    renderBloodBanks(banks, bloodGroupFilter = '') {
      const container = document.getElementById('bloodBanksList');
      if (!container) return;
  
      // Filter by blood group if specified
      const filtered = bloodGroupFilter 
        ? banks.filter(bank => bank.stock?.[this.getStockKey(bloodGroupFilter)] > 0)
        : banks;
  
      if (filtered.length === 0) {
        container.innerHTML = '<div class="col-span-full text-center py-8 text-gray-500">No blood banks found</div>';
        return;
      }
  
      container.innerHTML = filtered.map(bank => `
        <div class="bg-white p-6 rounded-lg shadow-md card-hover">
          <div class="flex justify-between items-start mb-4">
            <h3 class="font-bold text-lg text-gray-900">${bank.name}</h3>
            <span class="text-xs px-2 py-1 ${bank.verified ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'} rounded">
              ${bank.verified ? '✓ Verified' : 'Unverified'}
            </span>
          </div>
          
          <p class="text-gray-600 text-sm mb-3">${bank.address}, ${bank.city}</p>
          
          <div class="mb-4">
            <p class="text-xs text-gray-500 mb-2">Available Stock:</p>
            <div class="flex flex-wrap gap-1">
              ${this.renderStockBadges(bank.stock)}
            </div>
          </div>
          
          <div class="flex items-center justify-between text-sm">
            <span class="text-gray-500">📞 ${bank.contactNumber}</span>
            <span class="text-gray-500">${bank.isOpenToday ? '🟢 Open' : '🔴 Closed'}</span>
          </div>
          
          <div class="mt-4 pt-4 border-t flex gap-2">
            <button onclick="BloodBank.viewDetails('${bank._id}')" class="flex-1 px-3 py-2 text-blue-600 border border-blue-600 rounded hover:bg-blue-50 text-sm">
              View Details
            </button>
            <button onclick="BloodBank.contact('${bank.contactNumber}')" class="flex-1 px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm">
              Contact
            </button>
          </div>
        </div>
      `).join('');
    },
  
    // Render stock badges
    renderStockBadges(stock) {
      if (!stock) return '<span class="text-gray-400">No data</span>';
      
      const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
      return bloodGroups.map(group => {
        const key = this.getStockKey(group);
        const units = stock[key] || 0;
        if (units === 0) return null;
        
        return `<span class="${Utils.getBloodTypeClass(group)} text-xs px-2 py-1 rounded">${group}: ${units}</span>`;
      }).filter(Boolean).join('');
    },
  
    // Add markers to map
    addMarkersToMap(banks) {
      // Clear existing markers
      this.markers.forEach(marker => this.map.removeLayer(marker));
      this.markers = [];
  
      banks.forEach(bank => {
        if (!bank.location?.coordinates) return;
        
        const [lng, lat] = bank.location.coordinates;
        const marker = L.marker([lat, lng]).addTo(this.map);
        
        const popupContent = `
          <strong>${bank.name}</strong><br>
          ${bank.address}<br>
          <small>${bank.contactNumber}</small><br>
          <button onclick="BloodBank.viewDetails('${bank._id}')" class="mt-2 px-3 py-1 bg-blue-600 text-white rounded text-xs">View</button>
        `;
        
        marker.bindPopup(popupContent);
        this.markers.push(marker);
      });
    },
  
    // Helper: Convert blood group to stock key
    getStockKey(bloodGroup) {
      return bloodGroup.replace('+', 'Plus').replace('-', 'Minus');
    },
  
    // View bank details (placeholder)
    viewDetails(bankId) {
      Utils.showAlert(`Viewing details for bank: ${bankId}`, 'info');
      // Could navigate to a detail page or open modal
    },
  
    // Contact blood bank
    contact(phone) {
      window.location.href = `tel:${phone}`;
    }
  };
  
  // Initialize on page load
  document.addEventListener('DOMContentLoaded', () => {
    // Only initialize if on blood-banks.html or dashboard
    if (document.getElementById('map')) {
      BloodBank.initMap();
    }
    
    // Load banks if on blood-banks page
    if (document.getElementById('bloodBanksList')) {
      BloodBank.loadBloodBanks();
    }
    
    // Search button handler
    const searchBtn = document.getElementById('searchBtn');
    if (searchBtn) {
      searchBtn.addEventListener('click', () => {
        const bloodGroup = document.getElementById('bloodGroupFilter')?.value;
        const maxDist = document.getElementById('distanceFilter')?.value;
        
        if (BloodBank.userLocation) {
          BloodBank.loadBloodBanks({
            lat: BloodBank.userLocation[0],
            lng: BloodBank.userLocation[1],
            maxDist: maxDist,
            bloodGroup: bloodGroup
          });
        } else {
          Utils.showAlert('Please allow location access or use "Use My Location"', 'warning');
        }
      });
    }
    
    // Use location button
    const useLocationBtn = document.getElementById('useLocationBtn');
    if (useLocationBtn) {
      useLocationBtn.addEventListener('click', () => {
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              BloodBank.userLocation = [position.coords.latitude, position.coords.longitude];
              BloodBank.loadBloodBanks({
                lat: BloodBank.userLocation[0],
                lng: BloodBank.userLocation[1]
              });
              Utils.showAlert('Location updated!', 'success');
            },
            () => Utils.showAlert('Could not get location', 'error')
          );
        }
      });
    }
  });