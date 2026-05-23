"""SMS service - uses Twilio if configured, otherwise mocks (logs to console)."""
import os
import logging

logger = logging.getLogger(__name__)

def _twilio_client():
    sid = os.environ.get('TWILIO_ACCOUNT_SID', '').strip()
    token = os.environ.get('TWILIO_AUTH_TOKEN', '').strip()
    if not sid or not token:
        return None
    try:
        from twilio.rest import Client
        return Client(sid, token)
    except Exception as e:
        logger.error(f"Twilio init failed: {e}")
        return None


async def send_sms(to_phone: str, message: str) -> dict:
    """Send SMS via Twilio. If not configured, logs as mock."""
    if not to_phone:
        return {"status": "skipped", "reason": "no phone"}
    
    client = _twilio_client()
    from_phone = os.environ.get('TWILIO_PHONE_NUMBER', '').strip()
    
    if not client or not from_phone:
        logger.info(f"[SMS MOCKED] To: {to_phone} | Message: {message}")
        return {"status": "mocked", "to": to_phone, "message": message}
    
    try:
        sms = client.messages.create(body=message, from_=from_phone, to=to_phone)
        return {"status": "sent", "sid": sms.sid}
    except Exception as e:
        logger.error(f"SMS send failed: {e}")
        return {"status": "failed", "error": str(e)}


def get_order_status_message(order_id: str, status: str, customer_name: str = "") -> str:
    """Generate friendly SMS message for order status updates."""
    short_id = order_id[:8]
    messages = {
        "confirmed": f"Hi {customer_name}! Your Swaad Sadan order #{short_id} is confirmed. We'll start preparing soon. 🍛",
        "preparing": f"Good news! Order #{short_id} is being freshly prepared by our chefs. 👨‍🍳",
        "out_for_delivery": f"Your order #{short_id} is out for delivery! It will reach you soon. 🛵",
        "delivered": f"Enjoy your meal! Order #{short_id} has been delivered. Thank you for choosing Swaad Sadan. ⭐",
        "cancelled": f"Order #{short_id} has been cancelled. Please contact support if this is unexpected.",
        "ready_for_pickup": f"Your order #{short_id} is ready for pickup at Swaad Sadan! 🍽️",
    }
    return messages.get(status, f"Order #{short_id} status updated to: {status}")
