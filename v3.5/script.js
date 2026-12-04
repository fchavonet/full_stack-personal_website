/************************
* THEME TOGGLE BEHAVIOR *
************************/

const themeToggleButton = document.getElementById("theme-toggle-button");
const themeButtonIcon = document.getElementById("theme-button-icon");

// Update theme icon.
function updateThemeButtonIcon() {
  const isDark = document.documentElement.classList.contains("dark");

  const sunIcon = themeButtonIcon.querySelector(".bi-sun-fill");
  const moonIcon = themeButtonIcon.querySelector(".bi-moon-fill");

  sunIcon.classList.toggle("-rotate-90", !isDark);
  sunIcon.classList.toggle("rotate-0", isDark);
  sunIcon.classList.toggle("opacity-0", !isDark);
  sunIcon.classList.toggle("opacity-100", isDark);

  moonIcon.classList.toggle("rotate-0", !isDark);
  moonIcon.classList.toggle("rotate-90", isDark);
  moonIcon.classList.toggle("opacity-100", !isDark);
  moonIcon.classList.toggle("opacity-0", isDark);
}

updateThemeButtonIcon();

themeToggleButton.addEventListener("click", () => {
  const isDark = document.documentElement.classList.toggle("dark");

  // Save theme preference for future visits.
  localStorage.setItem("theme", isDark ? "dark" : "light");

  updateThemeButtonIcon();
});


/***********************
* MOBILE MENU BEHAVIOR *
***********************/

const hamburgerButton = document.getElementById("mobile-menu-toggle-button");
const hamburgerIcon = document.getElementById("hamburger-icon");
const mobileMenu = document.getElementById("mobile-menu");

const mobileBreakpoint = 1280;
let isMenuOpen = false;

// Update hamburger icon.
function updateHamburgerIcon() {
  const menuIcon = hamburgerIcon.querySelector(".bi-list");
  const closeIcon = hamburgerIcon.querySelector(".bi-x");

  menuIcon.classList.toggle("rotate-90", isMenuOpen);
  menuIcon.classList.toggle("rotate-0", !isMenuOpen);
  menuIcon.classList.toggle("opacity-0", isMenuOpen);
  menuIcon.classList.toggle("opacity-100", !isMenuOpen);

  closeIcon.classList.toggle("rotate-0", isMenuOpen);
  closeIcon.classList.toggle("-rotate-90", !isMenuOpen);
  closeIcon.classList.toggle("opacity-100", isMenuOpen);
  closeIcon.classList.toggle("opacity-0", !isMenuOpen);
}

// Toggle mobile menu.
function toggleMobileMenu(open) {
  if (open && window.innerWidth >= mobileBreakpoint) {
    return;
  }

  if (isMenuOpen === open) {
    return;
  }

  isMenuOpen = open;

  // Restore focus before hiding the menu.
  if (!open && mobileMenu.contains(document.activeElement)) {
    hamburgerButton.focus();
  }

  mobileMenu.classList.toggle("translate-x-0", open);
  mobileMenu.classList.toggle("-translate-x-full", !open);
  mobileMenu.classList.toggle("invisible", !open);
  mobileMenu.inert = !open;

  hamburgerButton.setAttribute("aria-expanded", String(open));
  hamburgerButton.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");

  // Prevent scrolling behind the open menu.
  document.body.classList.toggle("overflow-hidden", open);

  updateHamburgerIcon();
}

// Hamburger button.
hamburgerButton.addEventListener("click", () => {
  toggleMobileMenu(!isMenuOpen);
});

// Navigation links.
mobileMenu.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    toggleMobileMenu(false);
  });
});

// Keyboard navigation.
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && isMenuOpen) {
    toggleMobileMenu(false);
  }
});

// Responsive.
window.addEventListener("resize", () => {
  if (window.innerWidth >= mobileBreakpoint) {
    toggleMobileMenu(false);
  }
});

// Initial state.
mobileMenu.inert = true;
updateHamburgerIcon();


/***********************
* TEXT ROTATE BEHAVIOR *
***********************/

const textRotate = document.getElementById("text-rotate");
const words = textRotate.children;

let currentWord = 0;

function resetTextRotation() {
  textRotate.style.transition = "none";
  textRotate.style.transform = "translateY(0)";
  currentWord = 0;

  void textRotate.offsetHeight;
  textRotate.style.removeProperty("transition");
}

function rotateText() {
  if (document.hidden || words.length < 2) return;

  // Recover even if transitionend was missed.
  if (currentWord >= words.length - 1) resetTextRotation();

  currentWord++;

  // Percentages are relative to the full column height.
  textRotate.style.transform = `translateY(-${currentWord * 100 / words.length}%)`;
}

textRotate.addEventListener("transitionend", (event) => {
  if (event.target === textRotate && event.propertyName === "transform" && currentWord === words.length - 1) {
    resetTextRotation();
  }
});

document.addEventListener("visibilitychange", resetTextRotation);
window.addEventListener("pageshow", resetTextRotation);

// Rotate every 2 seconds.
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  setInterval(rotateText, 2000);
}


/*****************************
* GITHUB STATISTICS BEHAVIOR *
*****************************/

const GITHUB_USER = "fchavonet";
const CACHE_KEY = "github_stats_cache";
const ETAG_KEY_USER = "github_etag_user";
const ETAG_KEY_REPOS = "github_etag_repos";
const EXPIRATION_KEY = "github_stats_expiration";

// Cache expiration duration: 24 hours.
const CACHE_DURATION = 24 * 60 * 60 * 1000;

// Fetch data with conditional request using ETag.
async function fetchWithEtag(url, etagKey) {
  const headers = { "Accept": "application/vnd.github.v3+json" };
  const savedEtag = localStorage.getItem(etagKey);

  if (savedEtag) {
    headers["If-None-Match"] = savedEtag;
  }

  const response = await fetch(url, { headers: headers });

  if (response.status === 304) {
    // Resource has not changed since last fetch.
    return null;
  }

  if (!response.ok) {
    throw new Error("GitHub API error (" + response.status + ")");
  }

  const newEtag = response.headers.get("ETag");

  if (newEtag) {
    localStorage.setItem(etagKey, newEtag);
  }

  const data = await response.json();
  return data;
}

// Fetch GitHub stats or use cached data.
async function updateGitHubStats() {
  const now = Date.now();
  const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
  const expiration = parseInt(localStorage.getItem(EXPIRATION_KEY) || "0", 10);

  // Use cached stats if still valid.
  if (cached && now < expiration) {
    displayStats(cached);
    populateProjectStars(cached.repos);
    return;
  }

  try {
    // Fetch user and repo data from GitHub.
    const [userData, reposData] = await Promise.all([
      fetchWithEtag("https://api.github.com/users/" + GITHUB_USER, ETAG_KEY_USER),
      fetchWithEtag("https://api.github.com/users/" + GITHUB_USER + "/repos?per_page=100", ETAG_KEY_REPOS)
    ]);

    // If no new data and cache is available, use cache.
    if (userData === null && reposData === null && cached) {
      displayStats(cached);
      populateProjectStars(cached.repos);
      localStorage.setItem(EXPIRATION_KEY, now + CACHE_DURATION);
      return;
    }

    const finalUser = userData || cached.user;
    const finalRepos = reposData || cached.repos;

    // Count total stars across all repositories.
    let totalStars = 0;
    for (let repo of finalRepos) {
      totalStars += repo.stargazers_count;
    }

    // Store relevant stats.
    const stats = {
      user: {
        public_repos: finalUser.public_repos,
        followers: finalUser.followers
      },
      repos: finalRepos,
      stars: totalStars
    };

    // Save to localStorage for 24h.
    localStorage.setItem(CACHE_KEY, JSON.stringify(stats));
    localStorage.setItem(EXPIRATION_KEY, now + CACHE_DURATION);

    // Display data in DOM.
    displayStats(stats);
    populateProjectStars(finalRepos);

  } catch (error) {
    console.error("Error updating GitHub statistics:", error);
    document.getElementById("repo-count").textContent = "...";
    document.getElementById("followers-count").textContent = "...";
    document.getElementById("stars-count").textContent = "...";
  }
}

// Update DOM elements with stats.
function displayStats(stats) {
  document.getElementById("repo-count").textContent = stats.user.public_repos;
  document.getElementById("followers-count").textContent = stats.user.followers;
  document.getElementById("stars-count").textContent = stats.stars;
}

// Fetch and display stars for each GitHub project card.
function populateProjectStars(repos) {
  const links = document.querySelectorAll("a[data-repo]");
  for (let link of links) {
    const repoName = link.dataset.repo;
    let count = "—";
    for (let repo of repos) {
      if (repo.name === repoName) {
        count = repo.stargazers_count;
        break;
      }
    }
    const placeholder = link.querySelector(".stars-placeholder");
    placeholder.textContent = count;
  }
}

updateGitHubStats();


/**************************
* YEAR COPYRIGHT BEHAVIOR *
**************************/

const year = document.getElementById("year");
year.textContent = new Date().getFullYear();
