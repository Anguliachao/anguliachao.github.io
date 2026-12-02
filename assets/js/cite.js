// "Cite" button for publications. See layouts/_partials/extend_head.html.
// The publication cards come from the theme patch. This script adds a button to each card
// that has a BibTeX entry, and shows the entry in a dialog.
(function () {
    "use strict";

    var source = document.getElementById("pub-bibtex");
    if (!source || !window.HTMLDialogElement) return;
    var entries = Object.create(null);   // title -> BibTeX
    try {
        JSON.parse(source.textContent).forEach(function (item) { entries[clean(item.title)] = item.bibtex; });
    } catch (e) { return; }

    // Hugo can change the white space in a title. Compare titles with single spaces.
    function clean(text) {
        return String(text).replace(/\s+/g, " ").trim();
    }

    var dialog = null;
    var code = null;
    var copy = null;

    function el(tag, cls, text) {
        var node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function track(title, action) {
        try {
            if (window.umami && window.umami.track) window.umami.track("pub-cite", { title: title, action: action });
        } catch (e) { /* analytics must not break the page */ }
    }

    function build() {
        dialog = el("dialog", "cite-dialog");
        dialog.setAttribute("aria-labelledby", "cite-dialog-title");
        var head = el("div", "cite-dialog-head");
        var title = el("h2", "", "BibTeX");
        title.id = "cite-dialog-title";
        var close = el("button", "cite-dialog-close", "Close");
        close.type = "button";
        close.addEventListener("click", function () { dialog.close(); });
        head.appendChild(title);
        head.appendChild(close);
        var pre = el("pre", "cite-dialog-pre");
        code = el("code");
        pre.appendChild(code);
        pre.tabIndex = 0;
        copy = el("button", "cite-dialog-copy", "Copy");
        copy.type = "button";
        copy.addEventListener("click", function () {
            var text = code.textContent;
            var done = function () {
                copy.textContent = "Copied";
                setTimeout(function () { copy.textContent = "Copy"; }, 2000);
            };
            track(dialog.dataset.title, "copy");
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(done, select);
            } else {
                select();
            }
        });
        copy.setAttribute("aria-live", "polite");
        // The padding is on the inner box. Thus a click with the dialog as its target is a click on the backdrop.
        var box = el("div", "cite-dialog-body");
        box.appendChild(head);
        box.appendChild(pre);
        box.appendChild(copy);
        dialog.appendChild(box);
        // Close only if the press and the release are both on the backdrop (not at the end of a text selection).
        var pressedOutside = false;
        dialog.addEventListener("mousedown", function (event) { pressedOutside = event.target === dialog; });
        dialog.addEventListener("click", function (event) {
            if (event.target === dialog && pressedOutside) dialog.close();
            pressedOutside = false;
        });
        document.body.appendChild(dialog);
    }

    // Fallback if the clipboard is not available: select the text.
    function select() {
        var range = document.createRange();
        range.selectNodeContents(code);
        var selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
    }

    function open(title) {
        if (!dialog) build();
        code.textContent = entries[title];
        copy.textContent = "Copy";
        dialog.dataset.title = title;
        dialog.showModal();
    }

    document.querySelectorAll(".publication-item").forEach(function (item) {
        var heading = item.querySelector(".publication-title");
        var content = item.querySelector(".publication-content");
        if (!heading || !content) return;
        var title = clean(heading.textContent);
        if (!(title in entries)) return;
        var links = item.querySelector(".publication-links");
        if (!links) {
            links = el("div", "publication-links publication-links-cite-only");
            content.appendChild(links);
        }
        var button = el("button", "pub-link pub-cite");
        button.type = "button";
        button.appendChild(el("span", "", "📚 Cite"));
        button.setAttribute("aria-haspopup", "dialog");
        button.addEventListener("click", function () {
            track(title, "open");
            open(title);
        });
        // Put the button after the last link button, before a badge image.
        var buttons = links.querySelectorAll("a.pub-link");
        var last = buttons.length ? buttons[buttons.length - 1] : null;
        if (last && last.nextSibling) links.insertBefore(button, last.nextSibling);
        else links.appendChild(button);
    });
})();
