/**
 * CARE CONNECT - CORE INTERACTIVITY ENGINE
 * Highly optimized SPA routing, state management, animations, and crisis simulators.
 */

document.addEventListener('DOMContentLoaded', () => {

    // ==========================================
    // 1. GLOBAL STATE & VARIABLES
    // ==========================================
    const state = {
        currentTheme: localStorage.getItem('careconnect-theme') || 'light',
        currentView: 'home-view',
        activeSosInterval: null,
        sosTimeout: null,
        sosHoldDuration: 3000, // 3 seconds to hold
        sosHoldTimer: null,
        sosProgress: 0,
        isTrackingActive: false,
        trackingInterval: null,
        testimonialIndex: 0
    };

    // DOM Elements Cache
    const preloader = document.getElementById('preloader');
    const header = document.querySelector('.navbar-header');
    const themeToggleBtn = document.getElementById('theme-toggle');
    const navLinksList = document.querySelector('.nav-links');
    const mobileNavToggle = document.querySelector('.mobile-nav-toggle');
    const viewSections = document.querySelectorAll('.view-section');
    
    // ==========================================
    // 2. PRELOADER & SETUP
    // ==========================================
    // Simulate initial telemetry initialization
    setTimeout(() => {
        if (preloader) {
            preloader.classList.add('fade-out');
            setTimeout(() => preloader.remove(), 600);
        }
        initCounterAnimations();
    }, 1500);

    // Set Saved Theme
    document.body.className = state.currentTheme + '-mode';

    // Sticky Navbar scroll detector
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('sticky');
        } else {
            header.classList.remove('sticky');
        }
    });

    // ==========================================
    // 3. SPA ROUTING SYSTEM (VIEWS SWAP)
    // ==========================================
    function switchView(targetViewId) {
        if (!targetViewId) return;
        
        // Remove active class from all sections
        viewSections.forEach(section => {
            section.classList.remove('active-view');
        });

        // Add active class to target section
        const targetSection = document.getElementById(targetViewId);
        if (targetSection) {
            targetSection.classList.add('active-view');
            state.currentView = targetViewId;
            
            // Sync navigation active indicator
            const navAnchors = document.querySelectorAll('.nav-links a');
            navAnchors.forEach(anchor => {
                const parentLi = anchor.parentElement;
                if (anchor.getAttribute('data-view') === targetViewId) {
                    parentLi.classList.add('active');
                } else {
                    parentLi.classList.remove('active');
                }
            });

            // Close mobile menu if active
            navLinksList.classList.remove('mobile-active');
            const barsIcon = mobileNavToggle.querySelector('i');
            if (barsIcon) {
                barsIcon.className = 'fa-solid fa-bars';
            }

            // Trigger scroll to top on switch
            window.scrollTo({ top: 0, behavior: 'smooth' });

            // Specific View Activations
            if (targetViewId === 'home-view') {
                setTimeout(initCounterAnimations, 300);
            }
            
            showToast(`Connected to ${targetSection.querySelector('h1')?.textContent.split(' | ')[0] || targetViewId.replace('-view','').toUpperCase()}`, 'info');
        }
    }

    // Intercept clicks on links that control view swaps
    document.body.addEventListener('click', (e) => {
        const link = e.target.closest('[data-view]');
        if (link) {
            e.preventDefault();
            const viewId = link.getAttribute('data-view');
            
            // Handle specific sub-navigation filter overrides
            const docFilter = link.getAttribute('data-filter');
            if (docFilter) {
                // Pre-filter doctors tab
                const docSpecTabs = document.querySelectorAll('.spec-tab');
                docSpecTabs.forEach(t => {
                    if(t.getAttribute('data-spec') === docFilter) {
                        t.click();
                    }
                });
            }
            
            switchView(viewId);
        }
    });

    // Mobile Navbar Menu Toggle
    if (mobileNavToggle) {
        mobileNavToggle.addEventListener('click', () => {
            navLinksList.classList.toggle('mobile-active');
            const icon = mobileNavToggle.querySelector('i');
            if (navLinksList.classList.contains('mobile-active')) {
                icon.className = 'fa-solid fa-xmark';
            } else {
                icon.className = 'fa-solid fa-bars';
            }
        });
    }

    // ==========================================
    // 4. THEME TOGGLER INTERACTION
    // ==========================================
    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', () => {
            if (state.currentTheme === 'light') {
                state.currentTheme = 'dark';
                document.body.className = 'dark-mode';
                showToast('Dark Mode Activated', 'success');
            } else {
                state.currentTheme = 'light';
                document.body.className = 'light-mode';
                showToast('Light Mode Activated', 'success');
            }
            localStorage.setItem('careconnect-theme', state.currentTheme);
        });
    }

    // ==========================================
    // 5. STATS ROLL-UP COUNTER ANIMATION
    // ==========================================
    function initCounterAnimations() {
        const counters = document.querySelectorAll('.counter');
        const speed = 200; // lower number = faster speed

        counters.forEach(counter => {
            const updateCount = () => {
                const target = parseFloat(counter.getAttribute('data-target'));
                const count = parseFloat(counter.innerText);
                
                // Determine increment size (integers vs decimals)
                const isDecimal = target % 1 !== 0;
                const increment = isDecimal ? target / speed : Math.ceil(target / speed);
                
                if (count < target) {
                    const newCount = isDecimal ? (count + increment).toFixed(1) : count + increment;
                    counter.innerText = newCount;
                    setTimeout(updateCount, 10);
                } else {
                    counter.innerText = target;
                }
            };
            counter.innerText = '0';
            updateCount();
        });
    }

    // Use intersection observer to restart counters when dashboard scrolls into view
    const observerOptions = { threshold: 0.1 };
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                initCounterAnimations();
            }
        });
    }, observerOptions);

    const statsDashboard = document.querySelector('.stats-dashboard');
    if (statsDashboard) {
        observer.observe(statsDashboard);
    }

    // ==========================================
    // 6. HOSPITAL MAP & SELECTION ROUTING
    // ==========================================
    const hospitalItems = document.querySelectorAll('.hospital-item');
    const filterTabs = document.querySelectorAll('.filter-tab');
    const routeLine = document.getElementById('map-route-line');
    const routeOverlay = document.getElementById('route-overlay-details');

    hospitalItems.forEach(item => {
        item.addEventListener('click', () => {
            // Highlight hospital item card
            hospitalItems.forEach(h => h.classList.remove('active-hosp'));
            item.classList.add('active-hosp');

            // Draw route on SVG map
            if (routeLine && routeOverlay) {
                routeLine.classList.remove('visible-route');
                
                // Get dummy coords based on hospital selection
                const distance = item.getAttribute('data-distance');
                const name = item.querySelector('h3').innerText;
                const occupancy = item.getAttribute('data-occupancy');

                // Simulate routing delay
                routeOverlay.innerHTML = `<h6>Calculating ambulance route...</h6><p>Plotting coordinates for ${name}</p>`;
                
                setTimeout(() => {
                    routeLine.classList.add('visible-route');
                    // Compute response speed estimation
                    const baseMinPerKm = 2.5; 
                    const calculatedEta = (parseFloat(distance) * baseMinPerKm).toFixed(1);
                    
                    routeOverlay.innerHTML = `
                        <h6 style="color: var(--emergency);"><i class="fa-solid fa-route"></i> Route Active to ${name}</h6>
                        <p>Distance: ${distance} km | Estimated Drive Time: <strong>${calculatedEta} Mins</strong></p>
                    `;
                    showToast(`Route mapped to ${name}`, 'success');
                }, 800);
            }
        });
    });

    // Hospital Grid Search Filters
    filterTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            filterTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            const filterType = tab.getAttribute('data-filter');

            hospitalItems.forEach(card => {
                const occupancy = parseInt(card.getAttribute('data-occupancy'));
                const distance = parseFloat(card.getAttribute('data-distance'));

                if (filterType === 'all') {
                    card.style.display = 'block';
                } else if (filterType === 'low-occupancy') {
                    if (occupancy < 80) {
                        card.style.display = 'block';
                    } else {
                        card.style.display = 'none';
                    }
                } else if (filterType === 'close') {
                    if (distance <= 5.0) {
                        card.style.display = 'block';
                    } else {
                        card.style.display = 'none';
                    }
                }
            });
        });
    });

    // Route Ambulance trigger
    document.body.addEventListener('click', (e) => {
        if (e.target.classList.contains('get-route-btn')) {
            e.stopPropagation();
            const card = e.target.closest('.hospital-item');
            if (card) card.click();
        }
    });

    // ==========================================
    // 7. TESTIMONIAL SLIDER CAROUSEL
    // ==========================================
    const testSlides = document.querySelectorAll('.test-slide');
    const testDots = document.querySelectorAll('.testimonial-dots .dot');

    function showTestimonial(index) {
        testSlides.forEach((slide, i) => {
            slide.classList.remove('active');
            testDots[i].classList.remove('active');
        });
        
        testSlides[index].classList.add('active');
        testDots[index].classList.add('active');
        state.testimonialIndex = index;

        // Animate slide shifts
        const container = document.querySelector('.testimonial-container');
        if (container) {
            container.style.transform = `translateX(-${index * 100}%)`;
        }
    }

    testDots.forEach(dot => {
        dot.addEventListener('click', () => {
            const index = parseInt(dot.getAttribute('data-index'));
            showTestimonial(index);
        });
    });

    // Auto loop slide
    setInterval(() => {
        let nextIndex = state.testimonialIndex + 1;
        if (nextIndex >= testSlides.length) {
            nextIndex = 0;
        }
        if(testSlides.length > 0) {
            showTestimonial(nextIndex);
        }
    }, 5000);

    // ==========================================
    // 8. FAQS COLLAPSIBLE ACCORDION
    // ==========================================
    const faqItems = document.querySelectorAll('.faq-item');

    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question');
        question.addEventListener('click', () => {
            const isOpen = item.classList.contains('faq-open');
            
            // Close other FAQs
            faqItems.forEach(f => f.classList.remove('faq-open'));
            
            if (!isOpen) {
                item.classList.add('faq-open');
            }
        });
    });

    // ==========================================
    // 9. CRISIS SOS PANIC TRIGGERS & TRACKING
    // ==========================================
    const sosPanicBtn = document.getElementById('sos-panic-btn');
    const sosCountdownText = document.getElementById('sos-countdown-feedback');
    const trackingPanel = document.getElementById('ambulance-tracking-panel');
    const trackingStatus = document.getElementById('tracking-status-text');
    const cancelSosBtn = document.getElementById('cancel-sos-btn');
    const locateMeBtn = document.getElementById('locate-me-btn');
    const liveLocationInput = document.getElementById('live-location');
    const sosForm = document.getElementById('sos-request-form');

    // Simulate location retrieval
    if (locateMeBtn && liveLocationInput) {
        locateMeBtn.addEventListener('click', () => {
            liveLocationInput.value = "Acquiring secure GPS satellite lock...";
            showToast('Querying GPS coordinates...', 'info');
            setTimeout(() => {
                liveLocationInput.value = "Lat: 40.7128° N, Lng: 74.0060° W | 120 Federal Plaza, NY";
                showToast('Precise location secured via telemetry.', 'success');
            }, 1200);
        });
    }

    // Press and Hold SOS Functionality
    if (sosPanicBtn) {
        const startSosCountdown = () => {
            state.sosProgress = 3;
            sosCountdownText.textContent = `ALERT TRIGGERING IN ${state.sosProgress}s... HOLD!`;
            
            // Visual pulse speedup during holding
            sosPanicBtn.style.animation = 'sosFlash 0.5s infinite';
            
            state.sosHoldTimer = setInterval(() => {
                state.sosProgress--;
                if (state.sosProgress <= 0) {
                    clearInterval(state.sosHoldTimer);
                    triggerEmergencyProtocol("PANIC_TAP");
                } else {
                    sosCountdownText.textContent = `ALERT TRIGGERING IN ${state.sosProgress}s... HOLD!`;
                }
            }, 1000);
        };

        const cancelSosCountdown = () => {
            if (state.sosHoldTimer) {
                clearInterval(state.sosHoldTimer);
                state.sosHoldTimer = null;
            }
            sosCountdownText.textContent = '';
            sosPanicBtn.style.animation = '';
            showToast('SOS countdown cancelled.', 'warning');
        };

        // Events for Desktop & Mobile
        sosPanicBtn.addEventListener('mousedown', startSosCountdown);
        sosPanicBtn.addEventListener('mouseup', cancelSosCountdown);
        sosPanicBtn.addEventListener('mouseleave', cancelSosCountdown);
        
        sosPanicBtn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            startSosCountdown();
        });
        sosPanicBtn.addEventListener('touchend', (e) => {
            e.preventDefault();
            cancelSosCountdown();
        });
    }

    // Form submission rescue dispatch
    if (sosForm) {
        sosForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const category = document.getElementById('emergency-category').value;
            const location = liveLocationInput.value;
            const contact = document.getElementById('contact-phone').value;
            
            triggerEmergencyProtocol("FORM_SUBMISSION", { category, location, contact });
        });
    }

    // Emergency Protocol Activation
    function triggerEmergencyProtocol(triggerType, data = null) {
        state.isTrackingActive = true;
        
        // Reset countdown feedbacks
        if (sosCountdownText) sosCountdownText.textContent = 'PROTOCOL INITIATED';
        if (sosPanicBtn) {
            sosPanicBtn.style.animation = '';
            sosPanicBtn.disabled = true;
        }

        showToast('CRITICAL: Emergency Alert Transmitted!', 'danger');
        
        // Show tracking dashboard panel
        if (trackingPanel) {
            trackingPanel.classList.remove('hidden');
            trackingPanel.scrollIntoView({ behavior: 'smooth' });
        }

        // Simulate step status bar progression
        const stepReceived = document.getElementById('step-received');
        const stepDispatched = document.getElementById('step-dispatched');
        const stepEnroute = document.getElementById('step-enroute');
        const stepArrived = document.getElementById('step-arrived');
        
        const etaVal = document.getElementById('tracking-eta-val');
        const distVal = document.getElementById('tracking-distance-val');
        const marker = document.getElementById('ambulance-marker');
        
        // Step 1: Received
        stepReceived.className = 'status-step active';
        trackingStatus.textContent = "SOS coordinates locked. Dispatching nearest unit...";

        // Step 2: Dispatched after 2.5 seconds
        setTimeout(() => {
            if (!state.isTrackingActive) return;
            stepReceived.className = 'status-step complete';
            stepDispatched.className = 'status-step active';
            trackingStatus.textContent = "Ambulance crew dispatched. Advanced Trauma Crew ID ER-12.";
            etaVal.textContent = "7.8 mins";
            distVal.textContent = "Distance: 4.2 km";
            showToast('Ambulance ER-12 Dispatched!', 'info');
        }, 2500);

        // Step 3: En route after 5 seconds + start moving marker
        setTimeout(() => {
            if (!state.isTrackingActive) return;
            stepDispatched.className = 'status-step complete';
            stepEnroute.className = 'status-step active';
            trackingStatus.textContent = "Ambulance en route. Speed 64 km/h. Stand by to meet responders.";
            showToast('Ambulance is now en route to your location.', 'success');
            
            // Move marker on Map (SVG translation animation)
            if (marker) {
                // Translate marker along grid paths: start 120,60 -> move to 380,60 -> move to 380,190
                marker.setAttribute('transform', 'translate(380, 60)');
                
                // Simulating continuous tracking feedback updating ETA
                let eta = 5.4;
                state.trackingInterval = setInterval(() => {
                    if (eta > 0.5) {
                        eta -= 0.8;
                        etaVal.textContent = `${eta.toFixed(1)} mins`;
                        distVal.textContent = `Distance: ${(eta * 0.55).toFixed(1)} km`;
                    } else {
                        clearInterval(state.trackingInterval);
                        
                        // Final step: Arrived
                        stepEnroute.className = 'status-step complete';
                        stepArrived.className = 'status-step active';
                        trackingStatus.textContent = "Responders have arrived outside your coordinate zone.";
                        etaVal.textContent = "0.0 mins";
                        distVal.textContent = "Arrived";
                        if (marker) marker.setAttribute('transform', 'translate(380, 190)');
                        showToast('Ambulance has arrived at your location!', 'success');
                    }
                }, 3000);
            }
        }, 6000);
    }

    // Cancel Active SOS
    if (cancelSosBtn) {
        cancelSosBtn.addEventListener('click', () => {
            state.isTrackingActive = false;
            clearInterval(state.trackingInterval);
            
            if (trackingPanel) {
                trackingPanel.classList.add('hidden');
            }
            if (sosPanicBtn) {
                sosPanicBtn.disabled = false;
            }
            if (sosCountdownText) {
                sosCountdownText.textContent = '';
            }

            // Reset step elements
            document.querySelectorAll('.status-step').forEach(step => {
                step.className = 'status-step';
            });
            const marker = document.getElementById('ambulance-marker');
            if (marker) {
                marker.setAttribute('transform', 'translate(120, 60)');
            }

            showToast('Emergency rescue request terminated.', 'warning');
        });
    }

    // ==========================================
    // 10. DOCTORS ROSTER - FILTER & SCHEDULER
    // ==========================================
    const doctorSearch = document.getElementById('doctor-search-input');
    const doctorGridItems = document.querySelectorAll('.doctor-card-item');
    const docSpecTabs = document.querySelectorAll('.spec-tab');
    
    // Search input handler
    if (doctorSearch) {
        doctorSearch.addEventListener('input', () => {
            const query = doctorSearch.value.toLowerCase();
            filterDoctors(query, getActiveSpecFilter());
        });
    }

    // Spec Tabs Click handler
    docSpecTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            docSpecTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            const spec = tab.getAttribute('data-spec');
            const query = doctorSearch ? doctorSearch.value.toLowerCase() : '';
            filterDoctors(query, spec);
        });
    });

    function getActiveSpecFilter() {
        const activeTab = document.querySelector('.spec-tab.active');
        return activeTab ? activeTab.getAttribute('data-spec') : 'all';
    }

    function filterDoctors(searchQuery, specFilter) {
        doctorGridItems.forEach(card => {
            const docName = card.querySelector('h3').innerText.toLowerCase();
            const docSpec = card.getAttribute('data-spec').toLowerCase();
            const hospital = card.querySelector('.hospital-affiliation').innerText.toLowerCase();
            
            const matchesSearch = docName.includes(searchQuery) || hospital.includes(searchQuery);
            const matchesSpec = specFilter === 'all' || docSpec === specFilter;
            
            if (matchesSearch && matchesSpec) {
                card.style.display = 'flex';
            } else {
                card.style.display = 'none';
            }
        });
    }

    // Doctor Booking Appointment Modal Logic
    const bookingModal = document.getElementById('booking-modal');
    const closeBookingBtn = document.getElementById('close-booking-modal');
    const bookingForm = document.getElementById('appointment-booking-form');
    const modalDocName = document.getElementById('modal-doctor-name');
    const modalFeeSum = document.getElementById('modal-consultation-fee');
    const slotBtns = document.querySelectorAll('.slot-btn');
    let selectedSlot = '02:00 PM';

    document.body.addEventListener('click', (e) => {
        if (e.target.classList.contains('book-consultation-btn')) {
            const docName = e.target.getAttribute('data-doc');
            const fee = e.target.getAttribute('data-fee');
            
            if (modalDocName && modalFeeSum && bookingModal) {
                modalDocName.textContent = docName;
                modalFeeSum.textContent = fee;
                bookingModal.classList.add('active-modal');
            }
        }
    });

    if (closeBookingBtn) {
        closeBookingBtn.addEventListener('click', () => {
            bookingModal.classList.remove('active-modal');
        });
    }

    slotBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            slotBtns.forEach(s => s.classList.remove('active'));
            btn.classList.add('active');
            selectedSlot = btn.getAttribute('data-time');
        });
    });

    if (bookingForm) {
        bookingForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const date = document.getElementById('booking-date').value;
            const doc = modalDocName.textContent;
            
            bookingModal.classList.remove('active-modal');
            showToast(`Appointment confirmed with ${doc} for ${date} at ${selectedSlot}.`, 'success');
        });
    }

    // Direct video now trigger
    document.body.addEventListener('click', (e) => {
        if (e.target.closest('.direct-call-btn')) {
            const docName = e.target.closest('.direct-call-btn').getAttribute('data-doc');
            showToast(`Calling secure telehealth servers to patch ${docName}...`, 'info');
            setTimeout(() => {
                showToast(`Unable to establish webcam connection: Telehealth server simulation active.`, 'warning');
            }, 2000);
        }
    });

    // ==========================================
    // 11. SERVICES MODAL POPUP
    // ==========================================
    const serviceModal = document.getElementById('service-modal');
    const closeServiceBtn = document.getElementById('close-service-modal');
    const serviceTitle = document.getElementById('service-modal-title');
    const serviceDesc = document.getElementById('service-modal-desc');
    const serviceActionBtn = document.getElementById('service-modal-action-btn');

    const serviceData = {
        'Ambulance Booking': {
            desc: 'Secure advanced cardiac ICU ambulances immediately. Features mechanical ventilation, automated medication pumps, telemetry linked directly with trauma room, and certified emergency paramedics.',
            view: 'emergency-view',
            btnText: 'Book Ambulance Now'
        },
        'Doctor Consultation': {
            desc: 'Connect with a certified virtual specialist via high-definition video link. Receive instant diagnosis, digital prescription sheets, first-aid assessment, and referrals to local trauma hubs.',
            view: 'doctors-view',
            btnText: 'Open Clinician Roster'
        },
        'Emergency Assistance': {
            desc: 'Access interactive triage checklists. Voice instructions for primary resuscitation, tourniquet tightening, stroke evaluation (FAST scale), and stabilization procedures for severe spinal accidents.',
            view: 'emergency-view',
            btnText: 'Open Emergency Console'
        },
        'Online Medical Support': {
            desc: 'Store encryption-secured copies of your clinical history, records of allergies, current prescriptions, and blood group data. Coordinates records seamlessly with dispatch paramedics during an SOS event.',
            view: 'contact-view',
            btnText: 'Query Support Team'
        },
        '24/7 Helpline': {
            desc: 'Dial direct VOIP links connected to trauma nurses. Includes triage scoring systems that help determine severity of symptoms prior to ambulance dispatch.',
            view: 'contact-view',
            btnText: 'View Hotlines'
        },
        'Nearby Hospital Finder': {
            desc: 'Search our real-time coverage directory for partner hospital resources. Displays live occupancy indices, trauma room queue lengths, available ICU ventilators, and automated route calculations.',
            view: 'home-view',
            btnText: 'Open Dashboard Map'
        }
    };

    document.body.addEventListener('click', (e) => {
        if (e.target.classList.contains('service-detail-trigger')) {
            const serviceKey = e.target.getAttribute('data-service');
            const data = serviceData[serviceKey];
            
            if (data && serviceModal) {
                serviceTitle.textContent = serviceKey;
                serviceDesc.textContent = data.desc;
                serviceActionBtn.setAttribute('data-view', data.view);
                serviceActionBtn.textContent = data.btnText;
                
                serviceModal.classList.add('active-modal');
            }
        }
    });

    if (closeServiceBtn) {
        closeServiceBtn.addEventListener('click', () => {
            serviceModal.classList.remove('active-modal');
        });
    }

    if (serviceActionBtn) {
        serviceActionBtn.addEventListener('click', () => {
            serviceModal.classList.remove('active-modal');
        });
    }

    // Close Modals on overlay click
    window.addEventListener('click', (e) => {
        if (e.target === bookingModal) bookingModal.classList.remove('active-modal');
        if (e.target === serviceModal) serviceModal.classList.remove('active-modal');
    });

    // ==========================================
    // 12. CONTACT FEEDBACK FORM SUBMISSION
    // ==========================================
    const contactForm = document.getElementById('contact-feedback-form');
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('contact-name').value;
            const subject = document.getElementById('contact-subject').value;
            
            showToast(`Message sent successfully. Thank you, ${name}!`, 'success');
            contactForm.reset();
        });
    }

    // ==========================================
    // 13. TOAST NOTIFICATION MODULE
    // ==========================================
    function showToast(message, type = 'info') {
        const toastContainer = document.getElementById('toast-container');
        if (!toastContainer) return;
        
        // Icons mapping based on type
        const icons = {
            info: 'fa-circle-info',
            success: 'fa-circle-check',
            warning: 'fa-triangle-exclamation',
            danger: 'fa-circle-radiation'
        };

        const toast = document.createElement('div');
        toast.className = `toast-message toast-${type}`;
        
        toast.innerHTML = `
            <i class="fa-solid ${icons[type] || 'fa-info'}"></i>
            <span>${message}</span>
        `;
        
        toastContainer.appendChild(toast);
        
        // Remove toast after 4s
        setTimeout(() => {
            toast.style.animation = 'toastFadeIn 0.3s ease reverse forwards';
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    }

});
