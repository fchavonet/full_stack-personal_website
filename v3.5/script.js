/************************
* THEME TOGGLE BEHAVIOR *
************************/

const themeToggleButton = document.getElementById("theme-toggle-button");
const themeButtonIcon = document.getElementById("theme-button-icon");

function updateThemeButtonIcon() {
  const isDark = document.documentElement.classList.contains("dark");

  const moonIcon = themeButtonIcon.querySelector(".bi-moon-fill");
  const sunIcon = themeButtonIcon.querySelector(".bi-sun-fill");

  moonIcon.classList.toggle("rotate-90", isDark);
  moonIcon.classList.toggle("rotate-0", !isDark);
  moonIcon.classList.toggle("opacity-0", isDark);
  moonIcon.classList.toggle("opacity-100", !isDark);

  sunIcon.classList.toggle("rotate-0", isDark);
  sunIcon.classList.toggle("-rotate-90", !isDark);
  sunIcon.classList.toggle("opacity-100", isDark);
  sunIcon.classList.toggle("opacity-0", !isDark);
}

updateThemeButtonIcon();

themeToggleButton.addEventListener("click", () => {
  const isDark = document.documentElement.classList.toggle("dark");

  localStorage.setItem("theme", isDark ? "dark" : "light");

  updateThemeButtonIcon();
});


/**************************
* YEAR COPYRIGHT BEHAVIOR *
**************************/

const year = document.getElementById("year");
year.textContent = new Date().getFullYear();
