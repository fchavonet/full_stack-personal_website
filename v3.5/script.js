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

  sunIcon.classList.toggle("rotate-90", isDark);
  sunIcon.classList.toggle("rotate-0", !isDark);
  sunIcon.classList.toggle("opacity-0", isDark);
  sunIcon.classList.toggle("opacity-100", !isDark);

  moonIcon.classList.toggle("rotate-0", isDark);
  moonIcon.classList.toggle("-rotate-90", !isDark);
  moonIcon.classList.toggle("opacity-100", isDark);
  moonIcon.classList.toggle("opacity-0", !isDark);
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

const mobileBreakpoint = 1024;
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
let isResetting = false;

function rotateText() {
  if (isResetting) {
    return;
  }

  currentWord++;

  // Percentages are relative to the full column height.
  textRotate.style.transform = `translateY(-${currentWord * 100 / words.length}%)`;
}

textRotate.addEventListener("transitionend", (event) => {
  if (event.target !== textRotate || event.propertyName !== "transform") {
    return;
  }

  // The last word duplicates the first for a seamless loop.
  if (currentWord === words.length - 1) {
    isResetting = true;

    // Reset instantly to the first word.
    textRotate.classList.add("transition-none");
    textRotate.style.transform = "translateY(0)";

    // Apply the reset before restoring animation.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        currentWord = 0;
        textRotate.classList.remove("transition-none");
        isResetting = false;
      });
    });
  }
});

// Rotate every 2 seconds.
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  setInterval(rotateText, 2000);
}


/**************************
* YEAR COPYRIGHT BEHAVIOR *
**************************/

const year = document.getElementById("year");
year.textContent = new Date().getFullYear();
