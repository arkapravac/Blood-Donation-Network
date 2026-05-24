// API Configuration
const API_CONFIG = {
    BASE_URL: window.location.hostname === 'localhost' 
      ? 'http://localhost:3000/api' 
      : 'https://your-production-url.com/api',
    
    ENDPOINTS: {
      // Auth
      LOGIN: '/auth/login',
      REGISTER: '/auth/register',
      PROFILE: '/auth/profile',
      
      // Blood Banks
      BLOOD_BANKS: '/bloodbanks',
      BLOOD_BANKS_NEARBY: '/bloodbanks/nearby',
      
      // Requests
      REQUESTS: '/requests',
      REQUESTS_URGENT: '/requests/urgent',
      
      // Events
      EVENTS: '/events',
      EVENTS_NEARBY: '/events/nearby',
    },
    
    // Headers for authenticated requests
    getHeaders(token) {
      return {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : ''
      };
    }
  };
  
  // Utility functions
  const Utils = {
    // Get token from localStorage
    getToken() {
      return localStorage.getItem('token');
    },
    
    // Save token to localStorage
    saveToken(token) {
      localStorage.setItem('token', token);
    },
    
    // Remove token
    removeToken() {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    },
    
    // Get user from localStorage
    getUser() {
      const user = localStorage.getItem('user');
      return user ? JSON.parse(user) : null;
    },
    
    // Save user to localStorage
    saveUser(user) {
      localStorage.setItem('user', JSON.stringify(user));
    },
    
    // Check if user is authenticated
    isAuthenticated() {
      return !!this.getToken();
    },
    
    // Redirect if not authenticated
    requireAuth() {
      if (!this.isAuthenticated()) {
        window.location.href = '/login.html';
      }
    },
    
    // Redirect if already authenticated
    redirectIfAuth() {
      if (this.isAuthenticated()) {
        window.location.href = '/dashboard.html';
      }
    },
    
    // Show loading state
    showLoading(button) {
      const originalText = button.innerHTML;
      button.disabled = true;
      button.innerHTML = '<span class="spinner mr-2"></span> Loading...';
      return originalText;
    },
    
    // Hide loading state
    hideLoading(button, originalText) {
      button.disabled = false;
      button.innerHTML = originalText;
    },
    
    // Show alert
    showAlert(message, type = 'info') {
      const alertDiv = document.createElement('div');
      alertDiv.className = `fixed top-4 right-4 px-6 py-4 rounded-lg shadow-lg z-50 transition-all transform translate-x-full ${
        type === 'success' ? 'bg-green-500 text-white' :
        type === 'error' ? 'bg-red-500 text-white' :
        type === 'warning' ? 'bg-yellow-500 text-white' :
        'bg-blue-500 text-white'
      }`;
      alertDiv.textContent = message;
      document.body.appendChild(alertDiv);
      
      setTimeout(() => alertDiv.classList.remove('translate-x-full'), 100);
      setTimeout(() => {
        alertDiv.classList.add('translate-x-full');
        setTimeout(() => alertDiv.remove(), 300);
      }, 3000);
    },
    
    // Format date
    formatDate(dateString) {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    },
    
    // Get blood type class
    getBloodTypeClass(bloodType) {
      const type = bloodType.replace(/[^A-Za-z]/g, '').toLowerCase();
      const sign = bloodType.includes('+') ? 'plus' : 'minus';
      return `blood-type-${type}-${sign}`;
    }
  };
  
  // API Helper
  const API = {
    async request(endpoint, options = {}) {
      const url = `${API_CONFIG.BASE_URL}${endpoint}`;
      const token = Utils.getToken();
      
      const config = {
        ...options,
        headers: {
          ...API_CONFIG.getHeaders(token),
          ...options.headers
        }
      };
      
      try {
        const response = await fetch(url, config);
        const data = await response.json();
        
        if (!response.ok) {
          throw new Error(data.message || 'Request failed');
        }
        
        return data;
      } catch (error) {
        console.error('API Error:', error);
        throw error;
      }
    },
    
    get(endpoint) {
      return this.request(endpoint, { method: 'GET' });
    },
    
    post(endpoint, body) {
      return this.request(endpoint, {
        method: 'POST',
        body: JSON.stringify(body)
      });
    },
    
    put(endpoint, body) {
      return this.request(endpoint, {
        method: 'PUT',
        body: JSON.stringify(body)
      });
    },
    
    patch(endpoint, body) {
      return this.request(endpoint, {
        method: 'PATCH',
        body: JSON.stringify(body)
      });
    },
    
    delete(endpoint) {
      return this.request(endpoint, { method: 'DELETE' });
    }
  };