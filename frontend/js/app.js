// Mobile menu toggle
const mobileMenuBtn = document.getElementById('mobile-menu-btn');
const mobileMenu = document.getElementById('mobile-menu');

if (mobileMenuBtn && mobileMenu) {
  mobileMenuBtn.addEventListener('click', () => {
    mobileMenu.classList.toggle('hidden');
  });
}

// Check authentication status on protected pages
function checkAuth() {
  const protectedPages = ['dashboard.html', 'profile.html', 'requests.html', 'blood-banks.html', 'events.html'];
  const currentPage = window.location.pathname.split('/').pop();
  
  if (protectedPages.includes(currentPage)) {
    Utils.requireAuth();
    updateUserNav();
  }
}

// Update navigation based on auth status
function updateUserNav() {
  const user = Utils.getUser();
  const nav = document.querySelector('nav .hidden.md\\:flex');
  
  if (nav && user) {
    // Add user menu or profile link
    const userMenu = document.createElement('div');
    userMenu.className = 'flex items-center space-x-4';
    userMenu.innerHTML = `
      <span class="text-gray-600">Welcome, ${user.name}</span>
      <a href="profile.html" class="text-blue-600 hover:text-blue-700">Profile</a>
      <button onclick="logout()" class="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">Logout</button>
    `;
    nav.appendChild(userMenu);
  }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  checkAuth();
});

// Global logout function
window.logout = logout;