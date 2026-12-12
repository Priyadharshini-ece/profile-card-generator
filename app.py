"""User Profile Card Generator - Flask Backend.

Serves the single-page frontend and provides a JSON API endpoint (POST /profile)
that validates user profile inputs and returns structured JSON responses.
"""

from urllib.parse import urlparse
from flask import Flask, jsonify, render_template, request

MAX_NAME_LENGTH = 100
MAX_BIO_LENGTH = 200
MAX_URL_LENGTH = 2048

app = Flask(__name__)


def validate_profile(data):
    """Validate incoming profile dictionary and return (cleaned_data, errors).

    Collects validation errors across all fields (name, bio, image_url) rather
    than stopping at the first invalid field.

    Note on XSS safety:
    Do NOT HTML-escape or modify user text on the server beyond trimming
    leading/trailing whitespace. The backend preserves the exact text so
    stored/returned values remain uncorrupted; XSS safety is enforced on the
    frontend by rendering all user text exclusively via textContent.
    """
    cleaned_data = {}
    errors = {}

    # Validate "name"
    if "name" not in data:
        errors["name"] = "Name is required."
    elif not isinstance(data["name"], str):
        errors["name"] = "Name must be a string."
    else:
        name = data["name"].strip()
        if not name:
            errors["name"] = "Name is required."
        elif len(name) > MAX_NAME_LENGTH:
            errors["name"] = f"Name must be {MAX_NAME_LENGTH} characters or fewer."
        else:
            cleaned_data["name"] = name

    # Validate "bio"
    if "bio" not in data:
        errors["bio"] = "Bio is required."
    elif not isinstance(data["bio"], str):
        errors["bio"] = "Bio must be a string."
    else:
        bio = data["bio"].strip()
        if not bio:
            errors["bio"] = "Bio is required."
        elif len(bio) > MAX_BIO_LENGTH:
            errors["bio"] = f"Bio must be {MAX_BIO_LENGTH} characters or fewer."
        else:
            cleaned_data["bio"] = bio

    # Validate "image_url"
    if "image_url" not in data:
        errors["image_url"] = "Image URL is required."
    elif not isinstance(data["image_url"], str):
        errors["image_url"] = "Image URL must be a string."
    else:
        image_url = data["image_url"].strip()
        if not image_url:
            errors["image_url"] = "Image URL is required."
        else:
            url_errors = []
            # Compare only the "https://" prefix case-insensitively.
            if image_url[:8].lower() != "https://":
                url_errors.append("Image URL must start with https://")
            else:
                parsed = urlparse(image_url)
                if not parsed.netloc or any(ch.isspace() for ch in image_url):
                    url_errors.append(
                        "Image URL must include a valid hostname after https://"
                    )

            if len(image_url) > MAX_URL_LENGTH:
                url_errors.append(
                    f"Image URL must be {MAX_URL_LENGTH} characters or fewer."
                )

            if url_errors:
                errors["image_url"] = " ".join(url_errors)
            else:
                cleaned_data["image_url"] = image_url

    return cleaned_data, errors


@app.get("/")
def index():
    """Render the main User Profile Card Generator page."""
    return render_template("index.html")


@app.post("/profile")
def create_profile():
    """Validate a JSON profile payload and return JSON with the trimmed profile."""
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return (
            jsonify(
                {
                    "success": False,
                    "message": "Request body must be valid JSON.",
                    "errors": {
                        "body": "Request body must be a valid JSON object."
                    },
                }
            ),
            400,
        )

    cleaned_data, errors = validate_profile(data)
    if errors:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "Validation failed.",
                    "errors": errors,
                }
            ),
            400,
        )

    return (
        jsonify(
            {
                "success": True,
                "message": "Profile created successfully.",
                "profile": cleaned_data,
            }
        ),
        200,
    )


@app.errorhandler(404)
def handle_not_found(_error):
    """Return JSON instead of an HTML error page for 404 responses."""
    return (
        jsonify(
            {
                "success": False,
                "message": "Resource not found.",
                "errors": {
                    "error": "The requested URL was not found on the server."
                },
            }
        ),
        404,
    )


@app.errorhandler(405)
def handle_method_not_allowed(_error):
    """Return JSON instead of an HTML error page for 405 responses."""
    return (
        jsonify(
            {
                "success": False,
                "message": "Method not allowed.",
                "errors": {
                    "error": "The HTTP method is not allowed for this endpoint."
                },
            }
        ),
        405,
    )


@app.errorhandler(500)
def handle_internal_error(_error):
    """Return JSON instead of an HTML error page for 500 responses."""
    return (
        jsonify(
            {
                "success": False,
                "message": "Internal server error.",
                "errors": {
                    "error": "An unexpected server error occurred."
                },
            }
        ),
        500,
    )


if __name__ == "__main__":
    app.run(debug=True, host="127.0.0.1", port=5000)
