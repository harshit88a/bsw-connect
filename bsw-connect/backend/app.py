"""
Buffalo Startup Week — Investor + Founder Connect
Flask Backend with Firestore (persistent storage)

To run:
  pip install flask flask-cors google-cloud-firestore
  source venv/bin/activate # (if using virtualenv)
  python app.py


Then open: http://localhost:8080
"""

import os
from datetime import datetime, timezone
from flask import Flask, jsonify, request
from flask_cors import CORS
from google.cloud import firestore
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail

app = Flask(__name__)
CORS(app)

# ─────────────────────────────────────────────
# Firestore initialization
# ─────────────────────────────────────────────
try:
    db = firestore.Client()
    print("✅ Firestore connected")
except Exception as e:
    print(f"⚠️  Firestore connection failed: {e}")
    print("   Running in fallback mode (in-memory storage)")
    db = None

VALID_ROLES    = {"investor", "founder"}
VALID_STATUSES = {"available", "busy", "connected"}

# Fallback in-memory storage if Firestore unavailable
fallback_users    = {}
fallback_interests = {}
fallback_matches   = {}
fallback_networking = False


# ─────────────────────────────────────────────
# Email helpers
# ─────────────────────────────────────────────

SENDGRID_API_KEY  = os.environ.get("SENDGRID_API_KEY")
SENDER_EMAIL      = os.environ.get("SENDER_EMAIL")

def send_match_email(recipient, matched_with):
    """Send a match notification email to one side of a mutual match."""
    if not SENDGRID_API_KEY:
        print("⚠️  SENDGRID_API_KEY not set — skipping email")
        return

    phone_line = f"📱 Phone: {matched_with['phoneNumber']}" if matched_with.get("phoneNumber") else ""

    body = f"""Hi {recipient['firstName']},

Great news — you have a new match at Buffalo Startup Week! 🎉

You and {matched_with['firstName']} {matched_with['lastName']} have both expressed interest in connecting.

Here are their contact details:

👤 Name:    {matched_with['firstName']} {matched_with['lastName']}
🏢 Company: {matched_with.get('company', 'N/A')} ({matched_with.get('stage', 'N/A')})
📧 Email:   {matched_with['email']}
{phone_line}

Reach out and make it happen!

— Buffalo Startup Week Connect
"""

    message = Mail(
        from_email=SENDER_EMAIL,
        to_emails=recipient["email"],
        subject=f"🎉 You matched with {matched_with['firstName']} {matched_with['lastName']} at Buffalo Startup Week!",
        plain_text_content=body,
    )

    try:
        sg = SendGridAPIClient(SENDGRID_API_KEY)
        sg.send(message)
        print(f"✅ Match email sent to {recipient['email']}")
    except Exception as e:
        print(f"⚠️  Failed to send match email to {recipient['email']}: {e}")


# ─────────────────────────────────────────────
# Settings / Networking Toggle
# ─────────────────────────────────────────────

@app.route("/api/settings", methods=["GET"])
def get_settings():
    """Get current app settings (e.g. networking enabled)"""
    global fallback_networking
    if db is None:
        return jsonify({"networkingEnabled": fallback_networking})
    try:
        doc = db.collection("settings").document("main").get()
        if doc.exists:
            data = doc.to_dict()
            return jsonify({"networkingEnabled": data.get("networkingEnabled", False)})
        return jsonify({"networkingEnabled": False})
    except Exception as e:
        print(f"⚠️  Firestore get settings failed: {e}")
        return jsonify({"networkingEnabled": False})


@app.route("/api/settings", methods=["POST"])
def update_settings():
    """Update app settings. Requires admin password."""
    global fallback_networking
    data = request.get_json(force=True)

    admin_password = os.environ.get("ADMIN_PASSWORD", "Buffalo2026")
    if data.get("adminPassword") != admin_password:
        return jsonify({"error": "Unauthorized"}), 403

    enabled = data.get("networkingEnabled")
    if not isinstance(enabled, bool):
        return jsonify({"error": "networkingEnabled must be a boolean"}), 400

    if db is None:
        fallback_networking = enabled
    else:
        try:
            db.collection("settings").document("main").set(
                {"networkingEnabled": enabled}, merge=True
            )
        except Exception as e:
            print(f"⚠️  Firestore update settings failed: {e}")
            fallback_networking = enabled

    return jsonify({"networkingEnabled": enabled})


# ─────────────────────────────────────────────
# User Profile / Session Endpoints
# Cross-device user data persistence
# ─────────────────────────────────────────────

@app.route("/api/users", methods=["GET"])
def list_users():
    """List all user profiles"""
    if db is None:
        result = list(fallback_users.values())
    else:
        try:
            docs = db.collection("users").stream()
            result = [doc.to_dict() for doc in docs]
            for user in result:
                user["id"] = user.get("email", "")
        except Exception as e:
            print(f"⚠️  Firestore list users failed: {e}")
            result = []
    return jsonify({"users": result, "count": len(result)})


@app.route("/api/users", methods=["POST"])
def save_user_profile():
    """Save or update user profile data"""
    data = request.get_json(force=True)
    email = data.get("email", "").strip().lower()

    if not email:
        return jsonify({"error": "Email is required"}), 400

    # Basic email format check
    if "@" not in email or "." not in email.split("@")[-1]:
        return jsonify({"error": "Invalid email address"}), 400

    user_data = {
        "email": email,
        "firstName": str(data.get("firstName", "")).strip()[:100],
        "lastName": str(data.get("lastName", "")).strip()[:100],
        "company": str(data.get("company", "")).strip()[:200],
        "role": data.get("role", ""),
        "stage": str(data.get("stage", "")).strip()[:100],
        "focus": str(data.get("focus", "")).strip()[:500],
        "looking": str(data.get("looking", "")).strip()[:500],
        "linkedin": str(data.get("linkedin", "")).strip()[:300],
        "bio": str(data.get("bio", "")).strip()[:500],
        "phoneNumber": str(data.get("phoneNumber", "")).strip()[:20],
        "avatar": str(data.get("avatar", "")).strip()[:10],
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }

    if user_data["role"] not in VALID_ROLES:
        return jsonify({"error": "role must be 'investor' or 'founder'"}), 400

    if db is None:
        fallback_users[email] = {**user_data, "id": email}
    else:
        db.collection("users").document(email).set(user_data, merge=True)

    return jsonify({**user_data, "id": email}), 201


@app.route("/api/users/<path:email>", methods=["GET"])
def get_user_profile(email):
    """Retrieve user profile by email"""
    email = email.strip().lower()
    if db is None:
        if email not in fallback_users:
            return jsonify({"error": "User not found"}), 404
        user = fallback_users[email]
    else:
        doc = db.collection("users").document(email).get()
        if not doc.exists:
            return jsonify({"error": "User not found"}), 404
        user = doc.to_dict()
        user["id"] = email

    return jsonify(user)


@app.route("/api/users/<path:email>", methods=["PATCH"])
def update_user_profile(email):
    """Update specific fields of a user profile"""
    email = email.strip().lower()
    data = request.get_json(force=True)

    allowed_fields = {"stage", "looking", "bio", "phoneNumber", "focus", "linkedin"}
    updates = {}
    for field in allowed_fields:
        if field in data:
            updates[field] = str(data[field]).strip()[:500]
    updates["updated_at"] = datetime.now(timezone.utc).isoformat()

    if db is None:
        if email not in fallback_users:
            return jsonify({"error": "User not found"}), 404
        fallback_users[email].update(updates)
        return jsonify(fallback_users[email])
    else:
        doc_ref = db.collection("users").document(email)
        if not doc_ref.get().exists:
            return jsonify({"error": "User not found"}), 404
        doc_ref.update(updates)
        return jsonify({"email": email, **updates})


@app.route("/api/users/<path:email>", methods=["DELETE"])
def delete_user_profile(email):
    """Delete user profile"""
    email = email.strip().lower()
    if db is None:
        if email not in fallback_users:
            return jsonify({"error": "User not found"}), 404
        del fallback_users[email]
    else:
        db.collection("users").document(email).delete()

    return jsonify({"message": "User deleted"}), 200


# ─────────────────────────────────────────────
# Interests & Matches
# ─────────────────────────────────────────────

@app.route("/api/interests", methods=["POST"])
def express_interest():
    data    = request.get_json(force=True)
    from_id = data.get("from_id", "").strip().lower()
    to_id   = data.get("to_id", "").strip().lower()

    if not from_id or not to_id:
        return jsonify({"error": "from_id and to_id are required"}), 400
    if from_id == to_id:
        return jsonify({"error": "Cannot express interest in yourself"}), 400

    if db is None:
        if from_id not in fallback_users or to_id not in fallback_users:
            return jsonify({"error": "One or both users not found"}), 404

        interest_key = f"{from_id}_TO_{to_id}"
        fallback_interests[interest_key] = {
            "from_id": from_id, "to_id": to_id,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        reverse_key = f"{to_id}_TO_{from_id}"
        mutual = reverse_key in fallback_interests
        result = {"interest_id": interest_key, "mutual": mutual}

        if mutual:
            match_key = "_".join(sorted([from_id, to_id]))
            if match_key not in fallback_matches:
                fallback_matches[match_key] = {
                    "attendee_ids": [from_id, to_id],
                    "matched_at": datetime.now(timezone.utc).isoformat()
                }
            result["message"] = "Mutual match! Both parties expressed interest."
            send_match_email(fallback_users[from_id], fallback_users[to_id])
            send_match_email(fallback_users[to_id], fallback_users[from_id])
    else:
        # Validate both users exist in users collection
        if not db.collection("users").document(from_id).get().exists:
            return jsonify({"error": f"User {from_id} not found"}), 404
        if not db.collection("users").document(to_id).get().exists:
            return jsonify({"error": f"User {to_id} not found"}), 404

        # Use deterministic document ID so duplicates are idempotent
        interest_id = f"{from_id}_TO_{to_id}"
        interest_data = {
            "from_id": from_id, "to_id": to_id,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        db.collection("interests").document(interest_id).set(interest_data)

        # Check for mutual interest
        reverse_id = f"{to_id}_TO_{from_id}"
        mutual = db.collection("interests").document(reverse_id).get().exists

        result = {"interest_id": interest_id, "mutual": mutual}

        if mutual:
            match_id = "_".join(sorted([from_id, to_id]))
            is_new_match = not db.collection("matches").document(match_id).get().exists
            if is_new_match:
                match_data = {
                    "attendee_ids": [from_id, to_id],
                    "matched_at": datetime.now(timezone.utc).isoformat()
                }
                db.collection("matches").document(match_id).set(match_data)
                from_user = db.collection("users").document(from_id).get().to_dict()
                to_user   = db.collection("users").document(to_id).get().to_dict()
                send_match_email(from_user, to_user)
                send_match_email(to_user, from_user)
            result["message"] = "Mutual match! Both parties expressed interest."

    return jsonify(result), 201


@app.route("/api/interests/<path:from_id>/<path:to_id>", methods=["DELETE"])
def remove_interest(from_id, to_id):
    """Remove a previously expressed interest and any mutual match"""
    from_id = from_id.strip().lower()
    to_id   = to_id.strip().lower()

    if db is None:
        fallback_interests.pop(f"{from_id}_TO_{to_id}", None)
        match_key = "_".join(sorted([from_id, to_id]))
        fallback_matches.pop(match_key, None)
    else:
        db.collection("interests").document(f"{from_id}_TO_{to_id}").delete()
        match_id = "_".join(sorted([from_id, to_id]))
        db.collection("matches").document(match_id).delete()

    return jsonify({"message": "Interest removed"}), 200


@app.route("/api/interests/<path:attendee_id>", methods=["GET"])
def get_interests(attendee_id):
    """Get list of users this attendee has expressed interest in"""
    attendee_id = attendee_id.strip().lower()
    if db is None:
        to_ids = [v["to_id"] for v in fallback_interests.values() if v["from_id"] == attendee_id]
    else:
        query = db.collection("interests").where("from_id", "==", attendee_id)
        docs = query.stream()
        to_ids = [doc.to_dict()["to_id"] for doc in docs]

    return jsonify({"from_id": attendee_id, "interested_in": to_ids})


@app.route("/api/matches/<path:attendee_id>", methods=["GET"])
def get_matches(attendee_id):
    """Get all mutual matches for an attendee"""
    attendee_id = attendee_id.strip().lower()
    if db is None:
        result = [m for m in fallback_matches.values() if attendee_id in m["attendee_ids"]]
    else:
        query = db.collection("matches").where("attendee_ids", "array_contains", attendee_id)
        docs = query.stream()
        result = [doc.to_dict() for doc in docs]

    return jsonify({"attendee_id": attendee_id, "matches": result, "count": len(result)})


# ─────────────────────────────────────────────
# Legacy attendees endpoints (kept for compatibility)
# ─────────────────────────────────────────────

@app.route("/api/attendees", methods=["GET"])
def list_attendees():
    role   = request.args.get("role", "").strip()
    status = request.args.get("status", "").strip()
    search = request.args.get("search", "").strip().lower()

    if db is None:
        result = []
    else:
        try:
            query = db.collection("attendees")
            if role in VALID_ROLES:
                query = query.where("role", "==", role)
            if status in VALID_STATUSES:
                query = query.where("status", "==", status)
            docs = query.stream()
            result = [doc.to_dict() for doc in docs]
        except Exception as e:
            print(f"⚠️  Firestore query failed: {e}")
            result = []

    if search:
        fields = ("name", "company", "focus", "looking", "stage")
        result = [a for a in result if any(search in a.get(f, "").lower() for f in fields)]

    return jsonify({"attendees": result, "count": len(result)})


@app.route("/healthz")
def health():
    if db is None:
        status = "ok (fallback mode)"
        count = 0
    else:
        status = "ok"
        try:
            count = len(list(db.collection("users").stream()))
        except Exception:
            count = 0
    return jsonify({"status": status, "users_loaded": count}), 200


if __name__ == "__main__":
    print("\n BSW Connect API running at http://localhost:8080")
    print(" Test it: http://localhost:8080/api/users\n")
    app.run(host="0.0.0.0", port=8080, debug=True)
