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


/**************************
 * LOCATION GLOBE BEHAVIOR *
 **************************/

Promise.all([
  import("https://cdn.jsdelivr.net/npm/d3-geo@3.1.1/+esm"),
  import("https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/+esm"),
  fetch("https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json").then((response) => {
    if (!response.ok) {
      throw new Error("World map could not be loaded.");
    }

    return response.json();
  }),
]).then(([{ geoOrthographic, geoPath, geoRotation }, { mesh }, world]) => {
  const canvas = document.getElementById("location-globe");
  const resetButton = document.getElementById("globe-reset");

  if (!canvas || !resetButton) return;

  const context = canvas.getContext("2d");

  if (!context) return;

  const viewLatitude = 25;
  const orient = geoRotation([4.4861, -viewLatitude]);

  const brest = {
    type: "Point",
    coordinates: orient([-4.4861, 48.3904]),
  };

  const initialRotation = [0, 0];
  const rotation = [...initialRotation];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const rotationSpeed = 6;
  const returnDuration = 900;
  const pauseDuration = 30000;

  const coasts = mesh(world, world.objects.land);
  const borders = mesh(world, world.objects.countries, (a, b) => a !== b);

  // Adjust the map once to keep Brest at a constant height.
  [coasts, borders].forEach((geometry) => {
    geometry.coordinates = geometry.coordinates.map((line) => line.map(orient));
  });

  const front = geoOrthographic().clipAngle(90).precision(0.3);
  const back = geoOrthographic().reflectX(true).clipAngle(90).precision(0.3);

  const frontPath = geoPath(front, context).pointRadius(3);
  const backPath = geoPath(back, context);

  let width = 0;
  let height = 0;
  let pointer = null;
  let returning = null;
  let pauseUntil = 0;
  let previousTime = performance.now();

  // Enable keyboard and touch interaction.
  canvas.tabIndex = 0;
  canvas.style.touchAction = "none";

  function stroke(path, geometry, opacity, thickness) {
    context.beginPath();
    path(geometry);
    context.globalAlpha = opacity;
    context.lineWidth = thickness;
    context.stroke();
  }

  function draw() {
    if (!width || !height) return;

    front.rotate(rotation);
    back.rotate([rotation[0] + 180, -rotation[1]]);

    context.clearRect(0, 0, width, height);
    context.save();
    context.beginPath();
    context.arc(width / 2, height / 2, front.scale(), 0, Math.PI * 2);
    context.clip();

    const isDark = document.documentElement.classList.contains("dark");

    context.strokeStyle = isDark ? "#fafafa" : "#18181b";
    context.lineJoin = "round";

    stroke(backPath, coasts, 0.12, 0.7);
    stroke(frontPath, borders, 0.3, 0.6);
    stroke(frontPath, coasts, 0.9, 0.5);

    context.beginPath();
    context.arc(width / 2, height / 2, front.scale(), 0, Math.PI * 2);
    context.globalAlpha = 0.4;
    context.lineWidth = 0.8;
    context.stroke();

    context.beginPath();
    frontPath(brest);
    context.globalAlpha = 1;
    context.fillStyle = "#dc2626";
    context.fill();

    context.restore();
  }

  // Adapt to the canvas size and screen density.
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;

    if (!width || !height) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    [front, back].forEach((projection) => {
      projection
        .translate([width / 2, height / 2])
        .scale(Math.min(width, height) * 0.46);
    });

    draw();
  }

  function rotate(dx, dy) {
    rotation[0] = (rotation[0] + dx) % 360;
    rotation[1] = Math.max(-89.5, Math.min(89.5, rotation[1] + dy));

    draw();
  }

  function pauseRotation() {
    returning = null;
    pauseUntil = performance.now() + pauseDuration;
  }

  function returnTo(target, pauseAfter = false) {
    returning = {
      from: [...rotation],
      target: [...target],
      dx: ((target[0] - rotation[0] + 180) % 360 + 360) % 360 - 180,
      dy: target[1] - rotation[1],
      elapsed: 0,
      pauseAfter,
    };
  }

  // One animation loop for rotation and smooth transitions.
  function animate(time) {
    const elapsed = Math.min(time - previousTime, 50);
    previousTime = time;

    if (returning) {
      returning.elapsed += elapsed;

      const progress = Math.min(returning.elapsed / returnDuration, 1);
      const eased = progress * progress * (3 - 2 * progress);

      rotation[0] = returning.from[0] + returning.dx * eased;
      rotation[1] = returning.from[1] + returning.dy * eased;

      if (progress === 1) {
        const { target, pauseAfter } = returning;

        rotation[0] = target[0];
        rotation[1] = target[1];
        returning = null;

        if (pauseAfter) pauseRotation();
      }

      draw();
    } else if (!pointer && time >= pauseUntil && !reducedMotion.matches) {
      // Restore the initial axis after a manual tilt.
      if (rotation[1] !== 0) {
        returnTo([rotation[0], 0]);
      } else {
        rotate(elapsed * rotationSpeed / 1000, 0);
      }
    }

    requestAnimationFrame(animate);
  }

  // Mouse and touch controls.
  canvas.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;

    pauseRotation();

    pointer = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    };

    canvas.setPointerCapture(event.pointerId);
    canvas.focus({ preventScroll: true });
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!pointer || event.pointerId !== pointer.id) return;

    rotate(
      (event.clientX - pointer.x) * 0.6,
      -(event.clientY - pointer.y) * 0.6
    );

    pointer.x = event.clientX;
    pointer.y = event.clientY;
  });

  ["pointerup", "pointercancel", "lostpointercapture"].forEach((type) => {
    canvas.addEventListener(type, (event) => {
      if (pointer && event.pointerId === pointer.id) {
        pointer = null;
        pauseRotation();
      }
    });
  });

  canvas.addEventListener("keydown", (event) => {
    const directions = {
      ArrowLeft: [-8, 0],
      ArrowRight: [8, 0],
      ArrowUp: [0, 8],
      ArrowDown: [0, -8],
    };

    if (!directions[event.key]) return;

    event.preventDefault();
    pauseRotation();
    rotate(...directions[event.key]);
  });

  // Return to Brest, then pause for 30 seconds.
  resetButton.addEventListener("click", () => {
    pauseRotation();

    if (reducedMotion.matches) {
      rotation[0] = initialRotation[0];
      rotation[1] = initialRotation[1];
      draw();
      return;
    }

    returnTo(initialRotation, true);
  });

  new ResizeObserver(resize).observe(canvas);

  new MutationObserver(draw).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

  resize();
  requestAnimationFrame(animate);
}).catch((error) => {
  console.error("Error initializing globe:", error);
});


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
