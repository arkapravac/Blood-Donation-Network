// Donation Events Module
const Events = {
    map: null,
    markers: [],
  
    // Initialize map
    initMap(containerId = 'map') {
      if (this.map) this.map.remove();
      
      this.map = L.map(containerId).setView([22.5726, 88.3639], 12);
      
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
      }).addTo(this.map);
    },
  
    // Load events from API
    async loadEvents(filters = {}) {
      try {
        let endpoint = API_CONFIG.ENDPOINTS.EVENTS;
        
        if (filters.nearby && filters.lat && filters.lng) {
          endpoint = `${API_CONFIG.ENDPOINTS.EVENTS_NEARBY}?lat=${filters.lat}&lng=${filters.lng}&maxDist=${filters.maxDist || 50000}`;
        }
        
        const events = await API.get(endpoint);
        this.renderEvents(events, filters.status);
        this.addMarkersToMap(events);
        
        // Update count
        const countEl = document.getElementById('upcomingEventsCount');
        if (countEl) countEl.textContent = events.filter(e => e.status === 'upcoming').length;
        
      } catch (error) {
        console.error('Error loading events:', error);
        Utils.showAlert('Failed to load events', 'error');
      }
    },
  
    // Render events to DOM
    renderEvents(events, statusFilter = '') {
      const container = document.getElementById('eventsList');
      if (!container) return;
  
      // Filter by status
      const filtered = statusFilter 
        ? events.filter(e => e.status === statusFilter)
        : events;
  
      if (filtered.length === 0) {
        container.innerHTML = '<div class="col-span-full text-center py-8 text-gray-500">No events found</div>';
        return;
      }
  
      container.innerHTML = filtered.map(event => {
        const startDate = new Date(event.startDate);
        const endDate = new Date(event.endDate);
        const isOngoing = new Date() >= startDate && new Date() <= endDate;
        const progress = event.progressPercentage || 0;
        
        return `
          <div class="bg-white p-6 rounded-lg shadow-md card-hover">
            <div class="flex justify-between items-start mb-3">
              <h3 class="font-bold text-lg text-gray-900">${event.title}</h3>
              <span class="px-2 py-1 text-xs rounded ${
                event.status === 'ongoing' ? 'bg-green-100 text-green-800' :
                event.status === 'upcoming' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
              }">
                ${event.status}
              </span>
            </div>
            
            <p class="text-gray-600 text-sm mb-3">${event.description || 'No description'}</p>
            
            <div class="space-y-2 mb-4">
              <p class="text-sm text-gray-500">📍 ${event.location?.venueName || event.location?.address}</p>
              <p class="text-sm text-gray-500">📅 ${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}</p>
              <p class="text-sm text-gray-500">🏥 Organized by: ${event.organizer?.name || 'Unknown'}</p>
            </div>
            
            <!-- Progress Bar -->
            <div class="mb-4">
              <div class="flex justify-between text-xs text-gray-500 mb-1">
                <span>Progress</span>
                <span>${event.collectedUnits || 0}/${event.targetUnits} units</span>
              </div>
              <div class="w-full bg-gray-200 rounded-full h-2">
                <div class="bg-green-500 h-2 rounded-full transition-all" style="width: ${Math.min(progress, 100)}%"></div>
              </div>
            </div>
            
            <div class="flex items-center justify-between">
              <span class="text-sm text-gray-500">👥 ${event.registeredCount || 0}/${event.maxDonors} registered</span>
              ${event.status === 'upcoming' || isOngoing ? `
                <button onclick="Events.register('${event._id}')" class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm">
                  Register
                </button>
              ` : '<span class="text-sm text-gray-400">Event ended</span>'}
            </div>
          </div>
        `;
      }).join('');
    },
  
    // Add markers to map
    addMarkersToMap(events) {
      this.markers.forEach(marker => this.map.removeLayer(marker));
      this.markers = [];
  
      events.forEach(event => {
        const coords = event.location?.coordinates?.coordinates;
        if (!coords) return;
        
        const [lng, lat] = coords;
        const marker = L.marker([lat, lng], {
          icon: L.divIcon({
            className: 'bg-red-500 text-white rounded-full w-8 h-8 flex items-center justify-center text-xs font-bold border-2 border-white',
            html: 'BLOOD',
            iconSize: [32, 32]
          })
        }).addTo(this.map);
        
        marker.bindPopup(`<strong>${event.title}</strong><br>${event.location?.venueName}`);
        this.markers.push(marker);
      });
    },
  
    // Register for event
    async register(eventId) {
      try {
        await API.post(`${API_CONFIG.ENDPOINTS.EVENTS}/${eventId}/register`, {});
        Utils.showAlert('Successfully registered for event!', 'success');
        this.loadEvents(); // Refresh list
      } catch (error) {
        Utils.showAlert(error.message || 'Registration failed', 'error');
      }
    }
  };
  
  // Initialize on page load
  document.addEventListener('DOMContentLoaded', () => {
    // Initialize map if on events page
    if (document.getElementById('map')) {
      Events.initMap();
    }
    
    // Load events if on events page
    if (document.getElementById('eventsList')) {
      Events.loadEvents();
    }
    
    // Search nearby button
    const searchNearbyBtn = document.getElementById('searchNearbyBtn');
    if (searchNearbyBtn && navigator.geolocation) {
      searchNearbyBtn.addEventListener('click', () => {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            Events.loadEvents({
              nearby: true,
              lat: position.coords.latitude,
              lng: position.coords.longitude
            });
          },
          () => Utils.showAlert('Could not get location', 'error')
        );
      });
    }
    
    // Status filter
    document.getElementById('statusFilter')?.addEventListener('change', (e) => {
      Events.loadEvents({ status: e.target.value });
    });
  });