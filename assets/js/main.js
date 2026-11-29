'use strict';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function initNavigation() {
    const header = document.querySelector('.site-header');
    const menu = document.querySelector('.site-menu');
    const toggle = document.querySelector('.menu-toggle');
    const links = [...menu.querySelectorAll('a')];
    const sections = links.map(link => document.querySelector(link.hash));

    const close = document.querySelector('.menu-close');
    const backdrop = document.querySelector('.menu-backdrop');
    const mobile = window.matchMedia('(max-width: 850px)');

    function setMenu(open, restoreFocus = false) {
        menu.classList.toggle('is-open', open);
        backdrop.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        menu.inert = mobile.matches && !open;
        if (open) close.focus();
        else if (restoreFocus) toggle.focus();
    }

    toggle.addEventListener('click', () => setMenu(true));
    close.addEventListener('click', () => setMenu(false, true));
    backdrop.addEventListener('click', () => setMenu(false, true));

    menu.addEventListener('click', event => {
        const link = event.target.closest('a');
        if (!link || !menu.classList.contains('is-open')) return;
        setMenu(false);
        const section = document.querySelector(link.hash);
        section.tabIndex = -1;
        section.focus({ preventScroll: true });
    });

    menu.addEventListener('keydown', event => {
        if (!menu.classList.contains('is-open')) return;
        if (event.key === 'Escape') {
            setMenu(false, true);
            return;
        }
        if (event.key !== 'Tab') return;
        const lastLink = links.at(-1);
        if (event.shiftKey && document.activeElement === close) {
            event.preventDefault();
            lastLink.focus();
        } else if (!event.shiftKey && document.activeElement === lastLink) {
            event.preventDefault();
            close.focus();
        }
    });

    mobile.addEventListener('change', () => setMenu(false));
    setMenu(false);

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
    const lightbox = document.querySelector('#lightbox');
    const thumbnails = lightbox.querySelector('.lightbox-thumbs');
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
            const media = card.querySelector('.project-media');
            const frames = [cover, ...project.works.filter(work => work.src !== cover.src).slice(0, 2)];
            media.prepend(...frames.map(work => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'cover-zoom';
                button.setAttribute('aria-label', project.title + '، ' + work.title);
                button.setAttribute('aria-haspopup', 'dialog');
                button.append(makeImage(work, ''));
                button.onclick = () => openLightbox(project, project.works.indexOf(work));
                return button;
            }));
            card.querySelector('.project-category').textContent = project.categoryName;
            card.querySelector('.project-count').textContent = project.works.length + ' تصميم';
            card.querySelector('.project-button').textContent = project.title;
            card.querySelector('.project-description').textContent = project.description;
            card.querySelector('.project-button').addEventListener('click', () => openLightbox(project, 0));
            return card;
        });
        grid.replaceChildren(...cards);
        status.textContent = 'عدد المجموعات المعروضة: ' + matching.length;
    }

    function openLightbox(project, index) {
        activeProject = project;
        const buttons = project.works.map((work, position) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.setAttribute('aria-label', work.title);
            button.append(makeImage(work, ''));
            button.addEventListener('click', () => updateLightbox(position));
            return button;
        });
        thumbnails.replaceChildren(...buttons);
        lightbox.showModal();
        updateLightbox(index);
    }

    function updateLightbox(index) {
        const count = activeProject.works.length;
        activeIndex = (index + count) % count;
        const work = activeProject.works[activeIndex];
        const thumb = thumbnails.children[activeIndex];
        thumbnails.querySelector('[aria-current]')?.removeAttribute('aria-current');
        thumb.setAttribute('aria-current', 'true');
        if (thumbnails.contains(document.activeElement)) thumb.focus({ preventScroll: true });
        thumb.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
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

    lightbox.querySelector('[data-close]').addEventListener('click', () => lightbox.close());
    let backdropPress = false;
    function onBackdrop(event) {
        if (event.target !== lightbox) return false;
        const rect = lightbox.getBoundingClientRect();
        return event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom;
    }
    lightbox.addEventListener('pointerdown', event => { backdropPress = onBackdrop(event); });
    lightbox.addEventListener('click', event => {
        if (backdropPress && onBackdrop(event)) lightbox.close();
    });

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

    for (const collection of document.querySelectorAll('[data-showcase]')) {
        const project = projects.find(item => item.category === collection.dataset.showcase);
        if (!project) continue;
        const logos = project.category === 'logos';
        const rowCount = logos ? 3 : 2;
        const section = collection.closest('section');
        const pause = section.querySelector('.motion-toggle');
        const noun = logos ? 'الشعارات' : 'المنشورات';
        function pauseRows(paused) {
            collection.classList.toggle('paused', paused);
            pause.setAttribute('aria-pressed', String(paused));
            pause.textContent = (paused ? 'تشغيل حركة ' : 'إيقاف حركة ') + noun;
        }
        pauseRows(reducedMotion.matches);
        pause.onclick = () => pauseRows(!collection.classList.contains('paused'));
        reducedMotion.addEventListener('change', () => pauseRows(reducedMotion.matches));
        for (let row = 0; row < rowCount; row++) {
            const lane = document.createElement('div');
            lane.className = 'showcase-lane';
            const track = document.createElement('div');
            track.className = 'showcase-track';
            for (let copy = 0; copy < 2; copy++) {
                const group = document.createElement('div');
                group.className = 'showcase-group';
                for (let index = row; index < project.works.length; index += rowCount) {
                    const work = project.works[index];
                    const button = document.createElement('button');
                    button.type = 'button';
                    button.setAttribute('aria-label', 'تكبير ' + work.title);
                    if (copy) {
                        button.tabIndex = -1;
                        button.setAttribute('aria-hidden', 'true');
                    }
                    button.append(makeImage(work, ''));
                    button.onclick = () => {
                        openLightbox(project, index);
                    };
                    group.append(button);
                }
                track.append(group);
            }
            lane.append(track);
            collection.append(lane);
        }
        section.querySelectorAll('[data-scroll]').forEach(control => {
            control.onclick = () => {
                const step = control.dataset.scroll === 'next' ? 1 : -1;
                collection.querySelectorAll('.showcase-lane').forEach(lane => {
                    const animation = lane.firstChild.getAnimations()[0];
                    if (animation && !reducedMotion.matches) {
                        animation.currentTime = Math.max(0, Number(animation.currentTime) + step * 7000);
                    } else {
                        lane.scrollBy({ left: step * lane.clientWidth * .8 });
                    }
                });
            };
        });
    }

    const portraitButtons = [...document.querySelectorAll('.portrait-zoom')];
    const portraits = { works: portraitButtons.map(button => {
        const image = button.previousElementSibling;
        return { src: image.getAttribute('src'), title: image.alt, width: image.width, height: image.height };
    }) };
    portraitButtons.forEach((button, index) => {
        button.onclick = () => openLightbox(portraits, index);
    });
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


const soundToggle = document.querySelector('.sound-toggle');
let audioContext;
soundToggle.addEventListener('click', () => {
    const enabled = soundToggle.getAttribute('aria-pressed') !== 'true';
    soundToggle.setAttribute('aria-pressed', String(enabled));
    soundToggle.firstElementChild.className = enabled ? 'bi bi-volume-up' : 'bi bi-volume-mute';
    if (enabled && window.AudioContext) {
        audioContext ??= new AudioContext();
        audioContext.resume().catch(() => {});
    }
});
document.addEventListener('click', event => {
    if (!event.target.closest('button, a') || soundToggle.getAttribute('aria-pressed') !== 'true' || !audioContext) return;
    const tone = audioContext.createOscillator();
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(.025, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + .07);
    tone.frequency.value = 490;
    tone.connect(gain).connect(audioContext.destination);
    tone.start();
    tone.stop(audioContext.currentTime + .08);
});
