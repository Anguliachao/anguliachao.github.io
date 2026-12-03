// Image zoom of a post. A click on an image in the text opens it in a dialog that fills the window.
// In the dialog, a click on the image changes between "fit the window" and "full size".
// Full size is the pixel size of a raster image. For a vector image it is a width of up to 1400px.
// If full size is not larger than the fitted image, a click on the image closes the dialog.
// A click on the background, the Escape key, or the "Close" button closes the dialog.
// An image in a link keeps the function of the link. To exclude an image, put it in an element with the class "no-zoom".
(function () {
    if (typeof HTMLDialogElement === "undefined") return;

    var dialog = null, stage = null, large = null, opener = null;

    function build() {
        dialog = document.createElement("dialog");
        dialog.className = "zoom-dialog";
        dialog.setAttribute("aria-label", "Enlarged image");
        var close = document.createElement("button");
        close.type = "button";
        close.className = "zoom-close";
        close.setAttribute("aria-label", "Close");
        close.textContent = "×";
        stage = document.createElement("div");
        stage.className = "zoom-stage";
        large = document.createElement("img");
        large.className = "zoom-image";
        stage.appendChild(large);
        dialog.appendChild(close);
        dialog.appendChild(stage);
        document.body.appendChild(dialog);

        close.addEventListener("click", function () { dialog.close(); });
        dialog.addEventListener("click", function (event) {
            // A click on the image changes the size. A click on a different part closes the dialog.
            if (event.target === large) toggleSize();
            else if (event.target !== close) dialog.close();
        });
        // With the keyboard: the Enter key on the image changes the size.
        large.addEventListener("keydown", function (event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                toggleSize();
            }
        });
        dialog.addEventListener("close", function () {
            dialog.classList.remove("zoom-full");
            large.removeAttribute("src");
            if (opener) opener.focus({ preventScroll: true });
            opener = null;
        });
    }

    // "Full size" is useful only if it is larger than the fitted image.
    function canGrow() {
        if (dialog.classList.contains("zoom-full")) return true;
        if (dialog.classList.contains("zoom-vector")) return large.clientWidth < 1000;
        return large.naturalWidth > large.clientWidth + 1;
    }

    function toggleSize() {
        if (!canGrow()) { dialog.close(); return; }
        dialog.classList.toggle("zoom-full");
        stage.scrollTop = 0;
        stage.scrollLeft = Math.max(0, (stage.scrollWidth - stage.clientWidth) / 2);
        update();
    }

    function update() {
        var full = dialog.classList.contains("zoom-full");
        var grow = canGrow();
        dialog.classList.toggle("zoom-can-grow", grow && !full);
        // The image is a button only if a click changes its size.
        if (grow) {
            large.tabIndex = 0;
            large.setAttribute("role", "button");
            large.setAttribute("aria-label", full ? "Fit the image to the window" : "Show the image at full size");
        } else {
            large.removeAttribute("tabindex");
            large.removeAttribute("role");
            large.removeAttribute("aria-label");
        }
    }

    function open(img) {
        if (!dialog) build();
        opener = img;
        var source = img.currentSrc || img.src;
        dialog.classList.remove("zoom-full", "zoom-can-grow");
        dialog.classList.toggle("zoom-vector", /\.svg([?#]|$)/i.test(source));
        large.alt = img.alt || "";
        large.onload = update;
        large.src = source;
        dialog.showModal();
        update();
    }

    function enable(img) {
        if (img.classList.contains("zoomable")) return;
        img.classList.add("zoomable");
        img.tabIndex = 0;
        img.setAttribute("role", "button");
        img.setAttribute("aria-label", "Enlarge image" + (img.alt ? ": " + img.alt : ""));
    }

    // An image that did not load has no zoom.
    function disable(img) {
        img.classList.remove("zoomable");
        img.removeAttribute("tabindex");
        img.removeAttribute("role");
        img.removeAttribute("aria-label");
    }

    document.querySelectorAll(".post-content img").forEach(function (img) {
        if (img.closest("a, .no-zoom, .katex")) return;
        // A raster image that is complete and has no width did not load. A vector image can have no width.
        var vector = /\.svg([?#]|$)/i.test(img.currentSrc || img.src || "");
        if (!(img.complete && img.naturalWidth === 0 && !vector)) enable(img);
        img.addEventListener("error", function () { disable(img); });
        img.addEventListener("load", function () { enable(img); });
        img.addEventListener("click", function () {
            if (img.classList.contains("zoomable")) open(img);
        });
        img.addEventListener("keydown", function (event) {
            if (!img.classList.contains("zoomable")) return;
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                open(img);
            }
        });
    });
})();
