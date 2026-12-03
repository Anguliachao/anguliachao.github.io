// Table of contents of a post. assets/css/extended/post.css puts it beside the text on a wide screen.
// This script opens it there and marks the link of the section that the reader is in.
// Without this script the table of contents still works. It is then closed at the start and has no mark.
(function () {
    var toc = document.querySelector(".post-single > details.toc");
    if (!toc) return;

    // Keep this width the same as the media query in post.css.
    var wide = window.matchMedia("(min-width: 1340px)");
    var openAtStart = toc.open;
    function place() {
        toc.open = wide.matches ? true : openAtStart;
    }
    place();
    if (wide.addEventListener) wide.addEventListener("change", place);

    // Each link of the table of contents and its heading.
    var items = [];
    toc.querySelectorAll('a[href^="#"]').forEach(function (link) {
        var id = link.getAttribute("href").slice(1);
        try { id = decodeURIComponent(id); } catch (e) { /* keep the raw id */ }
        var heading = document.getElementById(id);
        if (heading) items.push({ link: link, heading: heading });
    });
    if (!items.length) return;

    var active = null;
    function mark() {
        // The current section is the last heading above a line near the top of the window.
        // The line is 32px below the top. A click on a link puts its heading at the top, and the
        // next heading is then below the line.
        var current = null;
        for (var i = 0; i < items.length; i++) {
            if (items[i].heading.getBoundingClientRect().top <= 32) current = items[i];
            else break;
        }
        // At the end of the page the last heading can stay below the line.
        // A page that does not scroll is not at its end.
        if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
            current = items[items.length - 1];
        }
        if (current === active) return;
        if (active) {
            active.link.classList.remove("toc-active");
            active.link.removeAttribute("aria-current");
        }
        active = current;
        if (!active) return;
        active.link.classList.add("toc-active");
        active.link.setAttribute("aria-current", "location");
        // Keep the marked link in view if the table of contents has its own scroll bar.
        if (wide.matches && toc.scrollHeight > toc.clientHeight) {
            var box = toc.getBoundingClientRect();
            var row = active.link.getBoundingClientRect();
            if (row.top < box.top + 40 || row.bottom > box.bottom - 16) {
                toc.scrollTop += row.top - box.top - toc.clientHeight / 2;
            }
        }
    }

    var waiting = false;
    function onScroll() {
        if (waiting) return;
        waiting = true;
        window.requestAnimationFrame(function () {
            waiting = false;
            mark();
        });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    mark();
})();
