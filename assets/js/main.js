'use strict';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function initNavigation() {
    const header = document.querySelector('.site-header');
    const menu = document.querySelector('.site-menu');
    const toggle = document.querySelector('.menu-toggle');
    const links = [...menu.querySelectorAll('a')];
    const sections = links.map(link => document.querySelector(link.hash));

    function setMenu(open) {
        menu.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', String(open));
    }

    toggle.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
    menu.addEventListener('click', event => {
        if (event.target.closest('a') && menu.classList.contains('is-open')) {
            setMenu(false);
            const section = document.querySelector(event.target.closest('a').hash);
            section.tabIndex = -1;
            section.focus({ preventScroll: true });
        }
    });
    document.addEventListener('click', event => {
        if (!header.contains(event.target)) setMenu(false);
    });
    header.addEventListener('keydown', event => {
        if (event.key === 'Escape' && menu.classList.contains('is-open')) {
            setMenu(false);
            toggle.focus();
        }
    });
    window.matchMedia('(max-width: 850px)').addEventListener('change', () => setMenu(false));

    function updateActiveLink() {
        const marker = header.offsetHeight + Math.min(150, window.innerHeight * .2);
        const last = sections.length - 1;
        const atBottom = window.scrollY > 0 &&
            window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
        const current = atBottom ? last : Math.max(0, sections.findLastIndex(section => section.getBoundingClientRect().top <= marker));
        links.forEach((link, index) => {
            if (index === current) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
        });
        header.classList.toggle('is-scrolled', window.scrollY > 8);
    }

    let frame = 0;
    function scheduleUpdate() {
        if (frame) return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            updateActiveLink();
        });
    }

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    window.addEventListener('load', scheduleUpdate);
    updateActiveLink();
}

function makeImage(work, alt = work.title) {
    const image = new Image(work.width, work.height);
    image.src = work.src;
    image.alt = alt;
    image.loading = 'lazy';
    image.decoding = 'async';
    return image;
}

function initPortfolio(projects) {
    const grid = document.querySelector('#projectsGrid');
    const filters = document.querySelector('.filters');
    const status = document.querySelector('#project-status');
    const gallery = document.querySelector('#clientModal');
    const galleryGrid = document.querySelector('#clientWorksGrid');
    const lightbox = document.querySelector('#lightbox');
    const lightImage = document.querySelector('#lightbox-image');
    const original = document.querySelector('#original-image');
    const caption = document.querySelector('#lightbox-caption');
    const previous = document.querySelector('#previous-image');
    const next = document.querySelector('#next-image');
    const cardTemplate = document.querySelector('#project-template');
    let activeProject;
    let activeIndex = 0;

    function renderCards(category) {
        const matching = category === 'all' ? projects : projects.filter(project => project.category === category);
        const cards = matching.map((project, index) => {
            const card = cardTemplate.content.firstElementChild.cloneNode(true);
            const cover = project.works.find(work => work.src === project.image);
            card.dataset.category = project.category;
            card.style.setProperty('--delay', index * 55 + 'ms');
            card.querySelector('.project-media').prepend(makeImage(cover, project.title));
            card.querySelector('.project-category').textContent = project.categoryName;
            card.querySelector('.project-count').textContent = project.works.length + ' تصميم';
            card.querySelector('button').textContent = project.title;
            card.querySelector('.project-description').textContent = project.description;
            card.querySelector('button').addEventListener('click', () => showGallery(project));
            return card;
        });
        grid.replaceChildren(...cards);
        status.textContent = 'عدد المجموعات المعروضة: ' + matching.length;
    }

    function showGallery(project) {
        activeProject = project;
        gallery.querySelector('h2').textContent = project.clientName;
        gallery.querySelector('p').textContent = project.clientDesc;
        const works = project.works.map((work, index) => {
            const button = document.createElement('button');
            const label = document.createElement('span');
            button.type = 'button';
            button.className = 'gallery-item';
            label.textContent = work.title;
            button.append(makeImage(work, ''), label);
            button.addEventListener('click', () => {
                updateLightbox(index);
                lightbox.showModal();
            });
            return button;
        });
        galleryGrid.replaceChildren(...works);
        gallery.showModal();
        gallery.scrollTop = 0;
    }

    function updateLightbox(index) {
        const count = activeProject.works.length;
        activeIndex = (index + count) % count;
        const work = activeProject.works[activeIndex];
        lightImage.width = work.width;
        lightImage.height = work.height;
        lightImage.alt = work.title;
        lightImage.src = work.src;
        original.href = work.src;
        caption.textContent = work.title + ' · ' + (activeIndex + 1) + ' من ' + count;
        previous.disabled = next.disabled = count < 2;
    }

    filters.addEventListener('click', event => {
        const filter = event.target.closest('button[data-filter]');
        if (!filter || filter.getAttribute('aria-pressed') === 'true') return;
        filters.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
        filter.setAttribute('aria-pressed', 'true');
        renderCards(filter.dataset.filter);
    });

    for (const dialog of [gallery, lightbox]) {
        dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
        let backdropPress = false;
        function onBackdrop(event) {
            if (event.target !== dialog) return false;
            const rect = dialog.getBoundingClientRect();
            return event.clientX < rect.left || event.clientX > rect.right ||
                event.clientY < rect.top || event.clientY > rect.bottom;
        }
        dialog.addEventListener('pointerdown', event => { backdropPress = onBackdrop(event); });
        dialog.addEventListener('click', event => {
            if (backdropPress && onBackdrop(event)) dialog.close();
        });
    }

    previous.addEventListener('click', () => updateLightbox(activeIndex - 1));
    next.addEventListener('click', () => updateLightbox(activeIndex + 1));
    lightbox.addEventListener('keydown', event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        updateLightbox(activeIndex + (event.key === 'ArrowLeft' ? 1 : -1));
    });

    let touchStart;
    lightImage.addEventListener('pointerdown', event => {
        if (event.pointerType !== 'touch') return;
        touchStart = event.clientX;
        lightImage.setPointerCapture(event.pointerId);
    });
    lightImage.addEventListener('pointerup', event => {
        if (touchStart === undefined) return;
        const distance = event.clientX - touchStart;
        touchStart = undefined;
        if (Math.abs(distance) > 45) updateLightbox(activeIndex + (distance > 0 ? 1 : -1));
    });
    lightImage.addEventListener('pointercancel', () => { touchStart = undefined; });

    renderCards('all');
}

function initMotion() {
    if (!('IntersectionObserver' in window)) return;
    const reveal = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add('is-visible');
            reveal.unobserve(entry.target);
        }
    }, { threshold: .15 });

    document.querySelectorAll('[data-reveal]').forEach(element => reveal.observe(element));
    document.querySelectorAll('.service, .skill').forEach((element, index) => {
        element.style.setProperty('--delay', (index % 3) * 65 + 'ms');
    });

    const stats = document.querySelector('.hero-stats');
    const counterObserver = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        counterObserver.disconnect();
        if (reducedMotion.matches) return;
        const counters = [...stats.querySelectorAll('[data-counter]')];
        const start = performance.now();
        function animate(now) {
            const progress = reducedMotion.matches ? 1 : Math.min((now - start) / 850, 1);
            const eased = 1 - (1 - progress) ** 3;
            counters.forEach(counter => {
                counter.textContent = Math.round(Number(counter.dataset.counter) * eased);
            });
            if (progress < 1) requestAnimationFrame(animate);
        }
        requestAnimationFrame(animate);
    }, { threshold: .5 });
    counterObserver.observe(stats);

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const hero = document.querySelector('.hero');
    const art = document.querySelector('.hero-art');
    hero.addEventListener('pointermove', event => {
        if (!finePointer.matches || reducedMotion.matches) return;
        const bounds = hero.getBoundingClientRect();
        art.style.setProperty('--art-x', ((event.clientX - bounds.left) / bounds.width - .5) * 24 + 'px');
        art.style.setProperty('--art-y', ((event.clientY - bounds.top) / bounds.height - .5) * 20 + 'px');
    }, { passive: true });
    function clearParallax() {
        art.style.removeProperty('--art-x');
        art.style.removeProperty('--art-y');
    }
    hero.addEventListener('pointerleave', clearParallax);
    reducedMotion.addEventListener('change', clearParallax);
}

document.documentElement.classList.add('has-js');
initNavigation();
if (typeof projectsData !== 'undefined') initPortfolio(projectsData.projects);
else document.querySelector('#project-status').classList.remove('visually-hidden');
initMotion();

