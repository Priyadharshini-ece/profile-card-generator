"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const MAX_BIO_LENGTH = 200;

    // Inline SVG data URI used as a safe fallback if the remote image fails to load.
    const PLACEHOLDER_AVATAR_URI =
        "data:image/svg+xml;charset=UTF-8," +
        encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="Placeholder avatar">' +
                '<rect width="120" height="120" fill="#e2e8f0"/>' +
                '<circle cx="60" cy="44" r="22" fill="#94a3b8"/>' +
                '<path d="M22 108c4-22 19-34 38-34s34 12 38 34" fill="#94a3b8"/>' +
            "</svg>"
        );

    const form = document.getElementById("profile-form");
    const nameInput = document.getElementById("name");
    const bioInput = document.getElementById("bio");
    const imageUrlInput = document.getElementById("image_url");
    const bioCounter = document.getElementById("bio-counter");
    const formMessage = document.getElementById("form-message");
    const submitBtn = document.getElementById("submit-btn");
    const resetBtn = document.getElementById("reset-btn");
    const emptyState = document.getElementById("empty-state");
    const cardSlot = document.getElementById("card-slot");

    const fieldMap = {
        name: {
            input: nameInput,
            errorEl: document.getElementById("name-error"),
        },
        bio: {
            input: bioInput,
            errorEl: document.getElementById("bio-error"),
        },
        image_url: {
            input: imageUrlInput,
            errorEl: document.getElementById("image_url-error"),
        },
    };

    /**
     * Clear all field-level errors, input error states, and the form banner.
     */
    function clearErrors() {
        formMessage.textContent = "";
        formMessage.className = "form-message";

        Object.values(fieldMap).forEach(({ input, errorEl }) => {
            errorEl.textContent = "";
            input.classList.remove("input-error");
            input.removeAttribute("aria-invalid");
        });
    }

    /**
     * Display a form-level status or error message.
     * @param {string} message
     * @param {"error"|"success"} type
     */
    function showFormMessage(message, type) {
        formMessage.textContent = message;
        formMessage.className = `form-message is-visible is-${type}`;
    }

    /**
     * Display per-field validation errors returned by the backend and focus the first invalid field.
     * @param {Record<string, string>} errors
     */
    function showFieldErrors(errors) {
        let firstInvalidInput = null;

        Object.keys(fieldMap).forEach((fieldName) => {
            const message = errors[fieldName];
            if (typeof message === "string" && message.length > 0) {
                const { input, errorEl } = fieldMap[fieldName];
                errorEl.textContent = message;
                input.classList.add("input-error");
                input.setAttribute("aria-invalid", "true");

                if (!firstInvalidInput) {
                    firstInvalidInput = input;
                }
            }
        });

        if (firstInvalidInput) {
            firstInvalidInput.focus();
        }
    }

    /**
     * Update the live character counter for the bio field.
     */
    function updateBioCounter() {
        const currentLength = bioInput.value.length;
        bioCounter.textContent = `${currentLength} / ${MAX_BIO_LENGTH}`;
        bioCounter.classList.toggle("is-over-limit", currentLength > MAX_BIO_LENGTH);
    }

    /**
     * Safely build and render the profile card from validated server data.
     *
     * Security note: Every user-supplied text value is assigned strictly via
     * element.textContent (never HTML parsing APIs) so HTML tags or scripts
     * are rendered literally as plain text and cannot execute (XSS protection).
     *
     * @param {{ name: string, bio: string, image_url: string }} profile
     */
    function renderProfileCard(profile) {
        cardSlot.replaceChildren();
        emptyState.hidden = true;

        const card = document.createElement("article");
        card.className = "profile-card";

        const banner = document.createElement("div");
        banner.className = "card-banner";
        banner.setAttribute("aria-hidden", "true");

        const body = document.createElement("div");
        body.className = "card-body";

        const avatarWrapper = document.createElement("div");
        avatarWrapper.className = "avatar-wrapper";

        const avatarImg = document.createElement("img");
        avatarImg.className = "card-avatar";
        avatarImg.src = profile.image_url;
        avatarImg.alt = `Profile picture of ${profile.name}`;
        avatarImg.referrerPolicy = "no-referrer";
        avatarImg.loading = "lazy";

        avatarImg.addEventListener("error", () => {
            if (avatarImg.dataset.fallbackApplied === "true") {
                return;
            }
            avatarImg.dataset.fallbackApplied = "true";
            avatarImg.src = PLACEHOLDER_AVATAR_URI;

            const note = document.createElement("p");
            note.className = "avatar-note";
            note.textContent = "Image could not be loaded.";
            avatarWrapper.appendChild(note);
        });

        avatarWrapper.appendChild(avatarImg);

        const nameHeading = document.createElement("h3");
        nameHeading.className = "card-name";
        nameHeading.textContent = profile.name;

        const bioParagraph = document.createElement("p");
        bioParagraph.className = "card-bio";
        bioParagraph.textContent = profile.bio;

        body.appendChild(avatarWrapper);
        body.appendChild(nameHeading);
        body.appendChild(bioParagraph);

        card.appendChild(banner);
        card.appendChild(body);
        cardSlot.appendChild(card);

        window.requestAnimationFrame(() => {
            card.classList.add("is-visible");
        });
    }

    /**
     * Handle form submission by sending raw input values to POST /profile.
     * @param {SubmitEvent} event
     */
    async function handleSubmit(event) {
        event.preventDefault();
        clearErrors();

        submitBtn.disabled = true;
        submitBtn.textContent = "Generating...";

        const payload = {
            name: nameInput.value,
            bio: bioInput.value,
            image_url: imageUrlInput.value,
        };

        try {
            const response = await fetch("/profile", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(payload),
            });

            let data;
            try {
                data = await response.json();
            } catch (_parseError) {
                showFormMessage("Could not reach the server. Please try again.", "error");
                return;
            }

            if (response.ok && data && data.success === true) {
                renderProfileCard(data.profile);
                showFormMessage(
                    data.message || "Profile created successfully.",
                    "success"
                );
            } else if (response.status === 400 && data && data.errors) {
                showFieldErrors(data.errors);
                showFormMessage(data.message || "Validation failed.", "error");
            } else {
                const message =
                    (data && data.message) ||
                    "Could not reach the server. Please try again.";
                showFormMessage(message, "error");
            }
        } catch (_networkError) {
            showFormMessage("Could not reach the server. Please try again.", "error");
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = "Generate Profile Card";
        }
    }

    /**
     * Reset the form, errors, character counter, and preview card to the initial empty state.
     */
    function handleReset() {
        form.reset();
        clearErrors();
        updateBioCounter();
        cardSlot.replaceChildren();
        emptyState.hidden = false;
    }

    bioInput.addEventListener("input", updateBioCounter);
    form.addEventListener("submit", handleSubmit);
    resetBtn.addEventListener("click", handleReset);

    updateBioCounter();
});
