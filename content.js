(function () {
    const addSaveButton = () => {
        if (document.getElementById("save-chat-as-pdf")) return;

        const btn = document.createElement("button");
        btn.textContent = "💾 Save Chat as PDF";
        btn.id = "save-chat-as-pdf";
        Object.assign(btn.style, {
            position: "fixed",
            top: "10px",
            right: "10px",
            zIndex: 10000,
            background: "#10a37f",
            color: "#fff",
            border: "none",
            padding: "10px 16px",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "14px",
            boxShadow: "0 2px 6px rgba(0,0,0,0.2)"
        });

        document.body.appendChild(btn);
        btn.onclick = exportChatAsPDF;
    };

    async function exportChatAsPDF() {
        const chat = document.querySelector("main");
        if (!chat) return alert("❌ Could not find chat container.");

        const clone = chat.cloneNode(true);

        // Add title
        const titleEl = document.createElement("h1");
        titleEl.textContent = document.title || "ChatGPT Conversation";
        titleEl.style.textAlign = "center";
        titleEl.style.marginBottom = "20px";
        titleEl.style.fontSize = "24px";
        clone.insertBefore(titleEl, clone.firstChild);

        // Clean up lists
        const cleanListItems = () => {
            const bullets = clone.querySelectorAll("ul > div, li > div");
            bullets.forEach(div => {
                const parent = div.closest("li");
                if (parent) {
                    parent.innerHTML = div.innerHTML;
                }
            });

            const divLists = clone.querySelectorAll("div[role='list']");
            divLists.forEach(divList => {
                const ul = document.createElement("ul");
                divList.querySelectorAll("div[role='listitem']").forEach(item => {
                    const li = document.createElement("li");
                    li.innerHTML = item.innerHTML;
                    ul.appendChild(li);
                });
                divList.replaceWith(ul);
            });
        };
        cleanListItems();

        // Remove unwanted UI
        clone.querySelectorAll(
            'textarea, header, nav, time, button, input[type="file"], .text-gray-400, .absolute, [data-testid="copy-button"]'
        ).forEach(el => el.remove());

        // 🔑 Convert images while still authenticated
        async function convertImageToBase64(imgEl) {
    return new Promise(resolve => {
        try {
            const canvas = document.createElement("canvas");
            const ctx = canvas.getContext("2d");

            // Use the live element directly (already authenticated)
            const img = imgEl;

            img.onload = () => {
                canvas.width = img.naturalWidth;
                canvas.height = img.naturalHeight;
                ctx.drawImage(img, 0, 0);
                try {
                    resolve(canvas.toDataURL("image/png"));
                } catch (err) {
                    console.warn("Canvas tainted for", img.src);
                    resolve(null);
                }
            };

            if (img.complete) {
                // If already loaded
                canvas.width = img.naturalWidth;
                canvas.height = img.naturalHeight;
                ctx.drawImage(img, 0, 0);
                try {
                    resolve(canvas.toDataURL("image/png"));
                } catch (err) {
                    console.warn("Canvas tainted for", img.src);
                    resolve(null);
                }
            } else {
                img.onerror = () => resolve(null);
            }
        } catch (e) {
            resolve(null);
        }
    });
}
        // Collect live & cloned images
        const liveImages = Array.from(document.querySelectorAll("img"));
        const clonedImages = Array.from(clone.querySelectorAll("img"));

        // Replace download links with <img>
        clone.querySelectorAll("a[download]").forEach(link => {
    const url = link.href;
    const img = document.createElement("img");
    img.src = url;
    link.replaceWith(img);
});

        // Convert live images and embed into clone
        const conversions = await Promise.all(liveImages.map(convertImageToBase64));
        conversions.forEach((base64, i) => {
            if (base64 && clonedImages[i]) {
                clonedImages[i].src = base64;
            }
        });

        // Styles
        const styles = `
            <style>
                body {
                    font-family: system-ui, sans-serif;
                    color: #1a1a1a;
                    margin: 40px;
                }
                .chat-message.user {
                    background: #e8f0fe;
                    padding: 1em;
                    margin-bottom: 1em;
                    border-left: 4px solid #1a73e8;
                }
                .chat-message.assistant {
                    background: #f1f3f4;
                    padding: 1em;
                    margin-bottom: 1em;
                    border-left: 4px solid #34a853;
                }
                h1 { font-weight: bold; }
                ul, li {
                    margin: 0;
                    padding-left: 1.2em;
                    list-style-type: disc;
                    line-height: 1.4em;
                }
                pre, code {
                    font-family: monospace;
                    background: #f5f5f5;
                    padding: 0.75em;
                    white-space: pre-wrap;
                    word-break: break-word;
                    overflow-x: auto;
                    display: block;
                    border-radius: 4px;
                }
                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin: 1em 0;
                }
                table, th, td {
                    border: 1px solid #ccc;
                }
                th, td {
                    padding: 8px;
                    text-align: left;
                }
                a {
                    color: #1a0dab;
                    text-decoration: underline;
                }
                img {
                    max-width: 100%;
                    height: auto;
                    page-break-inside: avoid;
                }
                @media print {
                    body { margin: 0; }
                    a::after {
                        content: " (" attr(href) ")";
                        font-size: 80%;
                    }
                }
            </style>
        `;

        const htmlContent = `
            <!DOCTYPE html>
            <html>
                <head>
                    <meta charset="utf-8">
                    <title>ChatGPT Export</title>
                    ${styles}
                </head>
                <body>
                    ${clone.innerHTML}
                </body>
            </html>
        `;

        // Open in new tab
        const blob = new Blob([htmlContent], { type: "text/html" });
        const url = URL.createObjectURL(blob);
        window.open(url, "_blank");
    }

    addSaveButton();
})();
