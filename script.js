// ==========================================================================
// PORTFOLIO GENERAL INTERACTION AND ANIMATION SCRIPT
// ==========================================================================

// --- SMOOTH SCROLL OVERRIDE FOR HASH NAVIGATION ON LOAD ---
// This checks if the page was opened with an anchor hash in the URL (e.g. index.html#about).
// If so, we temporarily disable smooth scroll behavior to let the browser snap directly
// to the correct section without a long, visual scroll jump behind the loader screen.
if (window.location.hash) {
  // Set scroll behavior to 'auto' to make the scroll instant on page load
  document.documentElement.style.scrollBehavior = 'auto';
  
  // Wait until the DOM content is fully loaded
  window.addEventListener('DOMContentLoaded', () => {
    // Re-enable smooth scroll after a brief delay (100ms) to ensure layout is settled
    setTimeout(() => {
      document.documentElement.style.scrollBehavior = 'smooth';
    }, 100);
  });
}

// Global list holding all DOM elements that should be animated on scroll
let reveals = [];

// --- SCROLL REVEAL FUNCTION ---
// Checks if elements inside the 'reveals' array have entered the viewport.
// If they have, it adds the 'active' class to trigger their CSS animations.
function revealOnScroll() {
  // Get current height of the viewport
  const windowHeight = window.innerHeight;

  // Loop through each reveal element
  reveals.forEach((element) => {
    // Skip if the element is already active
    if (element.classList.contains("active")) return;

    // Get the element's position relative to the viewport
    const rect = element.getBoundingClientRect();
    const elementTop = rect.top;
    const elementHeight = rect.height || element.offsetHeight;

    // Trigger reveal when at least 50% of the element (or 50% of viewport if element is taller than viewport) is visible
    const threshold = Math.min(elementHeight, windowHeight) / 2;

    // If the top of the element has crossed the threshold line from the bottom of the viewport
    if (elementTop < windowHeight - threshold) {
      // Add the active class to trigger the animation
      element.classList.add("active");
    }
  });
}

// --- PAGE LOADING TRANSITION & SPLIT PANEL LOADER ---
// Self-executing function to manage the entry loader panel states and animations.
(function () {
  // Get reference to loader container and main content wrapper
  const loader = document.getElementById('loader');
  const mainContent = document.getElementById('main-content');

  // Add 'js-enabled' class to body for pages that rely on JS animations
  document.body.classList.add('js-enabled');

  // Helper function to fade in main content
  const showContent = () => {
    if (mainContent) {
      // Small timeout to allow styling variables to settle
      setTimeout(() => {
        mainContent.classList.add('fade-in');
      }, 50);
    }
  };

  // Clear any legacy localStorage variables to prevent getting stuck in loading state
  try {
    localStorage.removeItem('portfolio_visited');
  } catch (e) {
    // Silent fail if localStorage is disabled or restricted
  }

  // Detect if the navigation event was a page refresh (reload)
  let isReload = false;
  try {
    const navEntries = performance.getEntriesByType('navigation');
    if (navEntries.length > 0 && navEntries[0].type === 'reload') {
      isReload = true;
    }
  } catch (e) {
    // Silent fail if navigation performance API is not supported
  }

  // Detect if referrer matches current site domain (internal navigation)
  let isInternalNavigation = false;
  if (document.referrer) {
    try {
      const referrerUrl = new URL(document.referrer);
      if (referrerUrl.hostname === window.location.hostname) {
        isInternalNavigation = true;
      }
    } catch (e) {
      // Silent fail on invalid URLs
    }
  }

  // Retrieve visit state in current browsing session
  const hasSeenSession = sessionStorage.getItem('portfolio_visited_session');

  // Sequence of words that will be written and exited inside the loader panels
  const words = ["INTERIOR", "DESIGNER", "PORTFOLIO"];
  let wordIndex = 0;

  // Get containers for top and bottom split halves
  const topContainer = document.getElementById("loader-text-top-container");
  const bottomContainer = document.getElementById("loader-text-bottom-container");

  // Creates wrapper with character spans to animate letters individually
  function createWordWrapper(word) {
    const wrapper = document.createElement('div');
    wrapper.className = 'loader-word-wrapper';
    
    const chars = word.split('');
    chars.forEach((char) => {
      const span = document.createElement('span');
      if (char === ' ') {
        span.className = 'loader-char char-space entering';
        span.innerHTML = '&nbsp;'; // Non-breaking space for layout
      } else {
        span.className = 'loader-char entering';
        span.innerText = char;
      }
      wrapper.appendChild(span);
    });
    
    return wrapper;
  }

  // Initializes first word within the loader containers
  function initWord(word, container) {
    if (!container) return;
    container.innerHTML = '';
    const wrapper = createWordWrapper(word);
    const spans = wrapper.querySelectorAll('.loader-char');
    spans.forEach((span) => {
      span.classList.remove('entering');
      span.classList.add('active');
    });
    container.appendChild(wrapper);
  }

  // Transition from one word to the next by staggering individual character entries and exits
  function transitionToWord(fromWord, toWord, callback) {
    const topOldWrapper = topContainer.querySelector('.loader-word-wrapper');
    const bottomOldWrapper = bottomContainer.querySelector('.loader-word-wrapper');
    
    const topNewWrapper = createWordWrapper(toWord);
    const bottomNewWrapper = createWordWrapper(toWord);
    
    if (topContainer) topContainer.appendChild(topNewWrapper);
    if (bottomContainer) bottomContainer.appendChild(bottomNewWrapper);
    
    // Force layout calculation for transition animations
    topNewWrapper.offsetHeight;
    
    const fromLength = fromWord.length;
    const toLength = toWord.length;
    const maxLength = Math.max(fromLength, toLength);
    
    // Stagger character entry and exit using timeout intervals
    for (let i = 0; i < maxLength; i++) {
      const delay = i * 45; // Stagger letters every 45ms
      setTimeout(() => {
        // Slide out old character
        if (i < fromLength) {
          if (topOldWrapper && topOldWrapper.children[i]) {
            topOldWrapper.children[i].classList.remove('active');
            topOldWrapper.children[i].classList.add('exiting');
          }
          if (bottomOldWrapper && bottomOldWrapper.children[i]) {
            bottomOldWrapper.children[i].classList.remove('active');
            bottomOldWrapper.children[i].classList.add('exiting');
          }
        }
        
        // Slide in new character
        if (i < toLength) {
          if (topNewWrapper && topNewWrapper.children[i]) {
            topNewWrapper.children[i].classList.remove('entering');
            topNewWrapper.children[i].classList.add('active');
          }
          if (bottomNewWrapper && bottomNewWrapper.children[i]) {
            bottomNewWrapper.children[i].classList.remove('entering');
            bottomNewWrapper.children[i].classList.add('active');
          }
        }
      }, delay);
    }
    
    // Callback after transition finishes
    const totalDuration = (maxLength - 1) * 45 + 300;
    setTimeout(() => {
      if (topOldWrapper) topOldWrapper.remove();
      if (bottomOldWrapper) bottomOldWrapper.remove();
      if (callback) callback();
    }, totalDuration);
  }

  // Split the loader panels to reveal page content
  function triggerReveal() {
    const splitLine = document.querySelector(".loader-split-line");
    const topPanel = document.querySelector(".loader-panel-top");
    const bottomPanel = document.querySelector(".loader-panel-bottom");

    // Draw the center split line
    if (splitLine) {
      splitLine.classList.add("active");
    }

    // Draw line (800ms) then slide panels up and down
    setTimeout(() => {
      if (topPanel) topPanel.classList.add("split-up");
      if (bottomPanel) bottomPanel.classList.add("split-down");
      if (splitLine) {
        splitLine.classList.add("hidden");
      }

      // Set session variable so loader isn't repeated on internal clicks
      sessionStorage.setItem('portfolio_visited_session', 'true');

      // Remove page scroll lock
      document.body.classList.remove('loading-active');
      showContent();

      // Initialize scroll reveal triggers
      setTimeout(() => {
        startScrollReveals();
      }, 100);

      // Hide loader container once animations finish
      if (loader) {
        loader.style.pointerEvents = 'none';
        setTimeout(() => {
          loader.style.display = 'none';
        }, 2600); // 800ms split line + 1800ms panels transition
      }
    }, 800);
  }

  // Reusable function to play the preloader animation
  function playPreloader() {
    if (!loader) return;
    
    // Lock scroll and show loader overlay
    document.body.classList.add('loading-active');
    loader.style.display = 'flex';
    loader.style.pointerEvents = 'all';
    
    const topPanel = document.querySelector(".loader-panel-top");
    const bottomPanel = document.querySelector(".loader-panel-bottom");
    const splitLine = document.querySelector(".loader-split-line");
    
    if (topPanel) topPanel.classList.remove("split-up");
    if (bottomPanel) bottomPanel.classList.remove("split-down");
    if (splitLine) {
      splitLine.classList.remove("active");
      splitLine.classList.remove("hidden");
    }
    
    // Hide main content
    if (mainContent) {
      mainContent.classList.remove('fade-in');
    }
    
    // Force reset scroll offset to top
    window.scrollTo(0, 0);
    // Strip address hash
    if (window.location.hash && window.history && window.history.replaceState) {
      window.history.replaceState(null, null, window.location.pathname);
    }

    // Reset cycled variables
    wordIndex = 0;

    // Start loading sequence
    initWord(words[0], topContainer);
    initWord(words[0], bottomContainer);
    
    function nextCycle() {
      if (wordIndex >= words.length - 1) {
        setTimeout(triggerReveal, 600); // Wait 600ms before splitting
        return;
      }
      
      const currentWord = words[wordIndex];
      wordIndex++;
      const nextWord = words[wordIndex];
      
      transitionToWord(currentWord, nextWord, () => {
        setTimeout(nextCycle, 600);
      });
    }
    
    setTimeout(nextCycle, 600);
  }

  // If the user refreshed or navigated internally: we bypass the preloader
  if (isReload || (hasSeenSession && isInternalNavigation)) {
    // Instantly hide the loader panel
    if (loader) loader.style.display = 'none';
    // Remove the scroll-lock class
    document.body.classList.remove('loading-active');
    // Reveal page contents
    showContent();
    // Initialize scrolling elements that should show immediately
    setTimeout(() => {
      startScrollReveals();
    }, 100);
  } else {
    // Start preloader on fresh load
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(playPreloader);
    } else {
      setTimeout(playPreloader, 200);
    }
  }

  // Track visibility state to show preloader when returning after >= 5 minutes
  let lastHiddenTime = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      lastHiddenTime = Date.now();
    } else if (document.visibilityState === 'visible') {
      if (lastHiddenTime > 0) {
        const timePassed = Date.now() - lastHiddenTime;
        const threshold = 5 * 60 * 1000; // 5 minutes in milliseconds
        if (timePassed >= threshold) {
          playPreloader();
        }
        lastHiddenTime = 0; // Reset timer
      }
    }
  });
})();

// --- PAGE NAVIGATION LINK INTERCEPTOR ---
// Listens to link clicks to perform custom outbound transition animations (fade-out page first)
document.addEventListener("click", (e) => {
  const link = e.target.closest("a");
  if (!link) return;

  const href = link.getAttribute("href");
  if (!href) return;

  // Ignore page anchors, emails, and tel links
  if (href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("javascript:")) return;

  // Ignore blank targets
  if (link.target === "_blank") return;

  try {
    const currentUrl = new URL(window.location.href);
    const targetUrl = new URL(link.href, window.location.href);

    // Fade out main content and navigate once animation completes (400ms)
    if (currentUrl.pathname !== targetUrl.pathname) {
      e.preventDefault();
      const mainContent = document.getElementById("main-content");
      if (mainContent) {
        mainContent.classList.remove("fade-in");
      }
      setTimeout(() => {
        window.location.href = link.href;
      }, 400);
    }
  } catch (err) {
    // Fail-safe fallback to default browser navigation if error occurs
  }
});

// --- BACK-FORWARD CACHE (BFcache) HANDLER ---
// Prevents displaying a blank white screen when navigating back in history.
window.addEventListener("pageshow", (event) => {
  const mainContent = document.getElementById("main-content");
  const loader = document.getElementById("loader");
  
  if (event.persisted) {
    if (loader) {
      loader.style.display = 'none';
      loader.classList.add('loader-hidden');
    }
    document.body.classList.remove('loading-active');
    if (mainContent) {
      mainContent.classList.add('fade-in');
    }
  } else {
    if (mainContent && (!loader || loader.style.display === 'none' || loader.classList.contains('loader-hidden'))) {
      mainContent.classList.add('fade-in');
    }
  }
});

// --- PHOTO VIEWER LIGHTBOX ---
// Initializes a fullscreen lightbox popup overlay when clicking project showcase images
function initLightbox() {
  const spots = document.querySelectorAll(".img-spot");
  if (spots.length === 0) return;

  // Enable magnifying glass cursor and add click event to each image container spot
  spots.forEach(spot => {
    spot.style.cursor = "zoom-in";
    spot.addEventListener("click", (e) => {
      e.stopPropagation();
      const img = spot.querySelector("img");
      if (img) {
        openLightbox(img.src, img.alt);
      }
    });
  });

  // Open the lightbox overlay
  function openLightbox(src, alt) {
    const overlay = document.createElement("div");
    overlay.className = "lightbox-overlay";
    
    const container = document.createElement("div");
    container.className = "lightbox-container";
    
    const lightboxImg = document.createElement("img");
    lightboxImg.className = "lightbox-image";
    lightboxImg.src = src;
    lightboxImg.alt = alt || "Full size view";
    
    const closeBtn = document.createElement("div");
    closeBtn.className = "lightbox-close-btn";
    closeBtn.innerHTML = "&times;";
    
    container.appendChild(lightboxImg);
    container.appendChild(closeBtn);
    overlay.appendChild(container);
    document.body.appendChild(overlay);
    
    // Disable document scrolling while lightbox is active
    document.body.style.overflow = "hidden";
    
    // Add activation class after layout injection to trigger transition
    setTimeout(() => {
      overlay.classList.add("active");
    }, 10);
    
    // Close lightbox and restore scroll behavior
    const closeLightbox = () => {
      overlay.classList.remove("active");
      document.body.style.overflow = "";
      setTimeout(() => {
        overlay.remove();
      }, 350);
    };
    
    // Close on background click (anywhere outside the image or close button)
    overlay.addEventListener("click", (e) => {
      if (e.target !== lightboxImg && e.target !== closeBtn) {
        closeLightbox();
      }
    });
    
    // Close on close button click
    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      closeLightbox();
    });

    // Toggle zoom scale when clicking directly on the image
    lightboxImg.addEventListener("click", (e) => {
      e.stopPropagation();
      if (scale === 1) {
        scale = 2;
        lightboxImg.style.cursor = "zoom-out";
      } else {
        scale = 1;
        translateX = 0;
        translateY = 0;
        lightboxImg.style.cursor = "zoom-in";
      }
      updateTransform();
    });
    
    // Close on escape key
    const escHandler = (e) => {
      if (e.key === "Escape") {
        closeLightbox();
        document.removeEventListener("keydown", escHandler);
      }
    };
    document.addEventListener("keydown", escHandler);

    // Zooming and Panning state variables
    let scale = 1;
    let translateX = 0;
    let translateY = 0;
    let isDragging = false;
    let startX = 0;
    let startY = 0;

    // Apply smooth styles to image transform actions
    lightboxImg.style.transformOrigin = "center center";
    lightboxImg.style.transition = "transform 0.15s cubic-bezier(0.2, 0.8, 0.2, 1)";
    lightboxImg.style.cursor = "zoom-in";

    function updateTransform() {
      lightboxImg.style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`;
    }

    // Scroll wheel zoom event listener
    overlay.addEventListener("wheel", (e) => {
      e.preventDefault();
      const zoomSpeed = 0.08;
      
      // Calculate zoom increment
      if (e.deltaY < 0) {
        scale = Math.min(scale * (1 + zoomSpeed), 6);
      } else {
        scale = Math.max(scale * (1 - zoomSpeed), 0.5);
      }

      // Reset coordinates if zoomed out
      if (scale <= 1.05) {
        scale = 1;
        translateX = 0;
        translateY = 0;
        lightboxImg.style.cursor = "zoom-in";
      } else {
        lightboxImg.style.cursor = "grab";
      }

      updateTransform();
    }, { passive: false });

    // Drag to pan starts
    lightboxImg.addEventListener("mousedown", (e) => {
      if (scale > 1) {
        isDragging = true;
        lightboxImg.style.cursor = "grabbing";
        lightboxImg.style.transition = "none";
        startX = e.clientX - translateX;
        startY = e.clientY - translateY;
        e.preventDefault();
      }
    });

    // Mouse pan movement
    window.addEventListener("mousemove", (e) => {
      if (isDragging && scale > 1) {
        translateX = e.clientX - startX;
        translateY = e.clientY - startY;
        updateTransform();
      }
    });

    // Mouse drag release
    window.addEventListener("mouseup", () => {
      if (isDragging) {
        isDragging = false;
        lightboxImg.style.cursor = "grab";
        lightboxImg.style.transition = "transform 0.15s cubic-bezier(0.2, 0.8, 0.2, 1)";
      }
    });

    // Mobile touch controls (Pan)
    lightboxImg.addEventListener("touchstart", (e) => {
      if (scale > 1 && e.touches.length === 1) {
        isDragging = true;
        lightboxImg.style.transition = "none";
        startX = e.touches[0].clientX - translateX;
        startY = e.touches[0].clientY - translateY;
      }
    });

    lightboxImg.addEventListener("touchmove", (e) => {
      if (isDragging && scale > 1 && e.touches.length === 1) {
        translateX = e.touches[0].clientX - startX;
        translateY = e.touches[0].clientY - startY;
        updateTransform();
      }
    });

    lightboxImg.addEventListener("touchend", () => {
      if (isDragging) {
        isDragging = false;
        lightboxImg.style.transition = "transform 0.15s cubic-bezier(0.2, 0.8, 0.2, 1)";
      }
    });
  }
}

// --- SETUP SCROLL REVEAL CONFIGURATIONS ---
// Assigns responsive animation classes and staggered delays to the sections of the site
function setupScrollReveals() {
  const isSubpage = ['residential.html', 'commercial.html', 'exterior.html'].some(p => window.location.pathname.includes(p));
  const isHome = !isSubpage;

  if (isHome) {
    // Clear static load classes on home page to allow reveal animations
    document.querySelectorAll('#home [class*="animate"]').forEach(el => {
      el.classList.remove('animate', 'delay-2', 'delay-3');
    });

    // --- HOME SECTION REVEAL ---
    const coverTitle = document.querySelector('.cover-title');
    if (coverTitle) {
      coverTitle.classList.add('reveal-mask-up');
      coverTitle.style.transitionDelay = '1.0s';
    }

    const coverName = document.querySelector('.cover-name');
    if (coverName) {
      coverName.classList.add('reveal-mask-right');
      coverName.style.transitionDelay = '1.3s';
    }

    const coverBlueBar = document.querySelector('.cover-blue-bar');
    if (coverBlueBar) {
      coverBlueBar.classList.add('reveal-mask-right');
      coverBlueBar.style.transitionDelay = '1.5s';
    }

    const coverBadge = document.querySelector('.cover-badge');
    if (coverBadge) {
      coverBadge.classList.add('reveal-mask-right');
      coverBadge.style.transitionDelay = '1.8s';
    }

    const coverRight = document.querySelector('.cover-right');
    if (coverRight) {
      coverRight.classList.add('reveal-mask-right');
      coverRight.style.transitionDelay = '1.5s';
    }

    const dotGrid = document.querySelector('.cover-dot-grid') || document.querySelector('#home div[style*="margin-left: 290px"]') || document.querySelector('#home .home-dot-grid');
    if (dotGrid) {
      dotGrid.classList.add('cover-dot-grid', 'reveal-scale-in');
      dotGrid.style.transitionDelay = '2.1s';
    }

    // --- ABOUT SECTION REVEAL ---
    const aboutTitle = document.querySelector('#about .section-title');
    if (aboutTitle) aboutTitle.classList.add('reveal-mask-up');

    const aboutPhotoBox = document.querySelector('#about .about-photo-box');
    if (aboutPhotoBox) aboutPhotoBox.classList.add('reveal-img-skew');

    const aboutDotGrid = document.querySelector('#about svg');
    if (aboutDotGrid && aboutDotGrid.parentElement) {
      aboutDotGrid.parentElement.classList.add('reveal-scale-in');
      aboutDotGrid.parentElement.style.transitionDelay = '0.3s';
    }

    const aboutText = document.querySelector('#about .about-text');
    if (aboutText) {
      aboutText.classList.add('reveal-fade-up');
      aboutText.style.transitionDelay = '0.2s';
    }

    // --- SKILLS SECTION REVEAL ---
    const eduTitle = document.querySelector('#education .section-title');
    if (eduTitle) eduTitle.classList.add('reveal-mask-up');

    const eduDotGrid = document.querySelector('#education svg');
    if (eduDotGrid && eduDotGrid.parentElement) {
      eduDotGrid.parentElement.classList.add('reveal-scale-in');
      eduDotGrid.parentElement.style.transitionDelay = '0.3s';
    }

    const eduGridChildren = document.querySelectorAll('#education .edu-grid > div');
    eduGridChildren.forEach((child, idx) => {
      child.classList.add('reveal-fade-up');
      child.style.transitionDelay = `${idx * 0.2}s`;
    });

    // --- WORK EXPERIENCE SECTION REVEAL ---
    const expTitle = document.querySelector('#experience .section-title');
    if (expTitle) expTitle.classList.add('reveal-mask-up');

    const expFloorPlan = document.querySelector('#experience .exp-floor-plan');
    if (expFloorPlan) expFloorPlan.classList.add('reveal-scale-in');

    const expLayer2 = document.querySelector('#experience #Layer_2');
    if (expLayer2 && expLayer2.parentElement) {
      expLayer2.parentElement.classList.add('reveal-fade-left');
      expLayer2.parentElement.style.transitionDelay = '0.2s';
    }

    const expItems = document.querySelectorAll('#experience .exp-item');
    expItems.forEach((item, idx) => {
      item.classList.add('reveal-fade-up');
      item.style.transitionDelay = `${idx * 0.15}s`;
    });

    // --- PROJECTS INTRO SECTION REVEAL ---
    const projIntroTitle = document.querySelector('#projects-intro .section-title');
    if (projIntroTitle) projIntroTitle.classList.add('reveal-mask-up');

    const projIntroDivider = document.querySelector('#projects-intro .proj-intro-divider') || document.querySelector('#projects-intro div[style*="height:3px"]');
    if (projIntroDivider) {
      projIntroDivider.classList.add('reveal-mask-right');
      projIntroDivider.style.transitionDelay = '0.2s';
    }

    const projIntroDotGrid = document.querySelector('#projects-intro svg[viewBox="0 0 72 54"]') || document.querySelector('#projects-intro svg');
    if (projIntroDotGrid) {
      projIntroDotGrid.classList.add('reveal-scale-in');
      projIntroDotGrid.style.transitionDelay = '0.3s';
    }

    const projIntroIllustration = document.querySelector('#projects-intro .my-project-svg-wrap');
    if (projIntroIllustration) projIntroIllustration.classList.add('reveal-fade-left');

    // --- PROJECT CATEGORIES SECTION REVEAL ---
    const catCards = document.querySelectorAll('#project-categories .category-card');
    catCards.forEach((card, idx) => {
      card.classList.add('reveal-fade-up');
      card.style.transitionDelay = `${idx * 0.15}s`;
    });

    // --- CONTACT SECTION REVEAL ---
    const contactTitle = document.querySelector('#contact .contact-title');
    if (contactTitle) contactTitle.classList.add('reveal-mask-up');

    const contactDivider = document.querySelector('#contact .contact-divider');
    if (contactDivider) {
      contactDivider.classList.add('reveal-mask-right');
      contactDivider.style.transitionDelay = '0.2s';
    }

    const contactRows = document.querySelectorAll('#contact .contact-row');
    contactRows.forEach((row, idx) => {
      row.classList.add('reveal-fade-up');
      row.style.transitionDelay = `${idx * 0.1}s`;
    });

    const contactIllustration = document.querySelector('#contact .contact-svg-wrap');
    if (contactIllustration) {
      contactIllustration.classList.add('reveal-fade-right');
      contactIllustration.style.transitionDelay = '0.3s';
    }
  }

  if (isSubpage) {
    // --- SUBPAGE DETAILS REVEAL ---
    const swatches = document.querySelectorAll('.palette-swatch');
    swatches.forEach((swatch, idx) => {
      swatch.classList.add('reveal-scale-in');
      swatch.style.transitionDelay = `${idx * 0.08}s`;
    });

    const slideHeaders = document.querySelectorAll('.slide-header-large');
    slideHeaders.forEach(header => {
      header.classList.add('reveal-mask-up');
    });

    const slideTitles = document.querySelectorAll('.slide-title-medium');
    slideTitles.forEach(title => {
      title.classList.add('reveal-mask-up');
      title.style.transitionDelay = '0.1s';
    });

    const slideDescs = document.querySelectorAll('.slide-desc-text');
    slideDescs.forEach(desc => {
      desc.classList.add('reveal-fade-up');
      desc.style.transitionDelay = '0.2s';
    });

    const badges = document.querySelectorAll('.slide-number-badge');
    badges.forEach(badge => {
      badge.classList.add('reveal-scale-in');
    });

    // Set image triggers inside each subpage slide
    const slides = document.querySelectorAll('.project-slide');
    slides.forEach(slide => {
      const spots = slide.querySelectorAll('.img-spot');
      spots.forEach((spot, idx) => {
        spot.style.transitionDelay = `${idx * 0.15}s`;
        
        // Apply different animations based on layout columns
        if (spot.closest('.slide-col-left')) {
          spot.classList.add('reveal-img-skew');
        } else if (spot.closest('.slide-col-right')) {
          if (idx % 2 === 0) {
            spot.classList.add('reveal-img-slide');
          } else {
            spot.classList.add('reveal-img-wipe');
          }
        }
      });
    });
  }

  // --- THANK YOU & FOOTER (GLOBAL) ---
  const tyTitle = document.querySelector('#thankyou .ty-title');
  if (tyTitle) tyTitle.classList.add('reveal-mask-up');

  const tyNameRow = document.querySelector('#thankyou .ty-name-row');
  if (tyNameRow) {
    tyNameRow.classList.add('reveal-mask-left');
    tyNameRow.style.transitionDelay = '0.2s';
  }

  const tyRight = document.querySelector('#thankyou .ty-right');
  if (tyRight) {
    const childDivs = tyRight.querySelectorAll('.ty-decor-left, .ty-decor-right');
    childDivs.forEach((div, idx) => {
      div.classList.add('reveal-scale-in');
      div.style.transitionDelay = `${0.3 + idx * 0.15}s`;
    });
  }

  const footerBottom = document.querySelector('.footer-bottom');
  if (footerBottom) {
    footerBottom.classList.add('reveal-fade-up');
    footerBottom.style.transitionDelay = '0.4s';
  }

  // Re-read all DOM nodes with transition reveal classes to fill the reveals list
  reveals = document.querySelectorAll(
    ".reveal, .reveal-fade-up, .reveal-fade-left, .reveal-fade-right, .reveal-scale-in, .reveal-mask-up, .reveal-mask-left, .reveal-mask-right, .reveal-img-skew, .reveal-img-slide, .reveal-img-wipe"
  );
}

// --- INITIALIZE SCROLL LISTENERS ---
// Uses IntersectionObserver if supported by browser for best performance, otherwise falls back to scroll listener
function startScrollReveals() {
  reveals = document.querySelectorAll(
    ".reveal, .reveal-fade-up, .reveal-fade-left, .reveal-fade-right, .reveal-scale-in, .reveal-mask-up, .reveal-mask-left, .reveal-mask-right, .reveal-img-skew, .reveal-img-slide, .reveal-img-wipe"
  );

  if ('IntersectionObserver' in window) {
    const observerOptions = {
      root: null,
      rootMargin: '0px 0px 50px 0px', // Trigger elements 50px before entering screen
      threshold: 0
    };

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
          obs.unobserve(entry.target); // Active static state
        }
      });
    }, observerOptions);

    reveals.forEach(el => observer.observe(el));
  } else {
    // Legacy fallback listener
    window.addEventListener("scroll", revealOnScroll);
    revealOnScroll();
  }
}

// --- MOBILE HAMBURGER MENU ---
// Handles clicking the hamburger button, sliding menu drawer, and clicking outside to close
function initHamburgerMenu() {
  const hamburgerBtn = document.getElementById('hamburger-toggle'); // Hamburger button reference
  const nav = document.querySelector('nav');                        // Navigation bar container
  const navList = document.querySelector('nav ul');                 // Unordered list of quick links
  const navLinks = document.querySelectorAll('nav ul a');           // Individual nav links

  if (!hamburgerBtn || !nav || !navList) return;                    // Safe check if navigation elements exist

  // Click event listener to toggle mobile navigation drawer
  hamburgerBtn.addEventListener('click', (e) => {
    e.stopPropagation();                                            // Stop event propagation to avoid document click close trigger
    nav.classList.toggle('menu-open');                              // Toggle class to transform hamburger icon and show drawer
    
    const isOpen = nav.classList.contains('menu-open');
    hamburgerBtn.setAttribute('aria-expanded', isOpen);             // Set accessibility attribute
  });

  // Close the navigation drawer when any link is tapped
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      nav.classList.remove('menu-open');                            // Hide drawer panel
      hamburgerBtn.setAttribute('aria-expanded', 'false');          // Set accessibility attribute
    });
  });

  // Close navigation drawer if user clicks anywhere outside the nav bar
  document.addEventListener('click', (e) => {
    const isClickInsideNav = nav.contains(e.target);                // Check if target is inside nav container
    if (!isClickInsideNav && nav.classList.contains('menu-open')) {
      nav.classList.remove('menu-open');                            // Dismiss drawer
      hamburgerBtn.setAttribute('aria-expanded', 'false');          // Set accessibility attribute
    }
  });
}

// --- MOBILE CAROUSELS FOR SUBPAGES ---
// Groups all slides within each project section into a single slide with an image carousel on mobile
function initMobileCarousels() {
  if (window.innerWidth > 768) return;

  const projectSections = document.querySelectorAll('.project-section-subpage');
  projectSections.forEach((section) => {
    const slides = section.querySelectorAll('.project-slide');
    if (slides.length === 0) return;

    const firstSlide = slides[0];
    const inner = firstSlide.querySelector('.slide-inner');
    if (!inner) return;

    // 1. Find header, title, desc
    const headerEl = section.querySelector('.slide-header-large');
    const titleEl = section.querySelector('.slide-title-medium');
    const descEl = section.querySelector('.slide-desc-text');

    const headerText = headerEl ? headerEl.innerText.trim() : '';
    const titleText = titleEl ? titleEl.innerText.trim() : '';
    const descText = descEl ? descEl.innerText.trim() : '';

    // 2. Find all swatches in the section
    const swatches = [];
    const swatchEls = section.querySelectorAll('.palette-swatch');
    swatchEls.forEach((sw) => {
      const clone = sw.cloneNode(true);
      swatches.push(clone);
    });

    // 3. Find all img-spot elements in the section
    const imgSpots = [];
    const allImgSpots = section.querySelectorAll('.img-spot');
    allImgSpots.forEach((spot) => {
      const clone = spot.cloneNode(true);
      const badge = clone.querySelector('.slide-number-badge');
      if (badge) badge.remove(); // Remove all slide numbers
      imgSpots.push(clone);
    });

    // 4. Rebuild the first slide's inner container
    inner.innerHTML = '';
    inner.className = 'slide-inner mobile-rebuilt';

    if (headerText) {
      const header = document.createElement('h1');
      header.className = 'slide-header-large';
      header.innerText = headerText;
      inner.appendChild(header);
    }

    if (titleText) {
      const title = document.createElement('h3');
      title.className = 'slide-title-medium';
      title.innerText = titleText;
      inner.appendChild(title);
    }

    if (descText) {
      const desc = document.createElement('p');
      desc.className = 'slide-desc-text';
      desc.innerText = descText;
      inner.appendChild(desc);
    }

    if (swatches.length > 0) {
      const paletteWrap = document.createElement('div');
      paletteWrap.className = 'palette-container mobile-palette';
      swatches.forEach(sw => paletteWrap.appendChild(sw));
      inner.appendChild(paletteWrap);
    }

    if (imgSpots.length > 0) {
      const carouselWrap = document.createElement('div');
      carouselWrap.className = 'slide-carousel-wrapper';
      imgSpots.forEach(spot => carouselWrap.appendChild(spot));
      inner.appendChild(carouselWrap);

      // Setup auto-scroll interval
      let activeIdx = 0;
      const totalImages = imgSpots.length;

      let intervalId = setInterval(() => {
        if (totalImages <= 1) return;
        activeIdx = (activeIdx + 1) % totalImages;
        const spotWidth = carouselWrap.offsetWidth;
        carouselWrap.scrollTo({
          left: activeIdx * spotWidth,
          behavior: 'smooth'
        });
      }, 3000);

      // Stop auto-slide on manual interaction
      carouselWrap.addEventListener('touchstart', () => {
        clearInterval(intervalId);
      }, { passive: true });
      carouselWrap.addEventListener('mousedown', () => {
        clearInterval(intervalId);
      });
    }

    // 5. Hide all other slides in this project section
    for (let i = 1; i < slides.length; i++) {
      slides[i].style.display = 'none';
    }
  });
}

// --- INITIALIZE ALL MODULES ---
function init() {
  if (sessionStorage.getItem('portfolio_visited_session') === 'true') {
    document.body.classList.add('bypass-reveals');
  }
  initHamburgerMenu();                                              // Call mobile drawer navigation module
  initMobileCarousels();                                            // Group mobile slide images into carousel
  initLightbox();                                                   // Call photo viewer lightbox module AFTER carousels are built
  setupScrollReveals();
  
  // If the page loader is bypassed, start scroll animations instantly
  const loader = document.getElementById('loader');
  if (!loader || loader.style.display === 'none') {
    setTimeout(() => {
      startScrollReveals();
    }, 100);
  }
}

// Attach load listeners
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
// --- PREVENT IMAGE DOWNLOADS & STEALING ---
document.addEventListener('contextmenu', (e) => {
  if (e.target.tagName === 'IMG' || e.target.closest('.img-spot') || e.target.closest('.lightbox-overlay')) {
    e.preventDefault();
  }
});
document.addEventListener('dragstart', (e) => {
  if (e.target.tagName === 'IMG' || e.target.closest('.img-spot')) {
    e.preventDefault();
  }
});
