"""
CareOps Platform - FastAPI Backend
Complete business operations platform with unified inbox, bookings, forms, inventory, and automation
"""

from fastapi import FastAPI, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime, timedelta
import psycopg2
from psycopg2.extras import RealDictCursor
import os
from contextlib import contextmanager

app = FastAPI(title="CareOps API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database connection
DB_CONFIG = {
    "host": "localhost",
    "database": "careops",
    "user": "postgres",
    "password": "123456", 
    "port": 5432
}

@contextmanager
def get_db():
    conn = psycopg2.connect(**DB_CONFIG, cursor_factory=RealDictCursor)
    try:
        yield conn
        conn.commit()
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        conn.close()

# ===== PYDANTIC MODELS =====

class WorkspaceCreate(BaseModel):
    business_name: str
    address: Optional[str] = None
    timezone: str = "UTC"
    contact_email: EmailStr

class UserCreate(BaseModel):
    workspace_id: int
    email: EmailStr
    name: str
    role: str  # 'owner' or 'staff'

class ContactCreate(BaseModel):
    name: str
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    message: Optional[str] = None

class BookingTypeCreate(BaseModel):
    name: str
    duration_minutes: int
    location: Optional[str] = None
    description: Optional[str] = None

class BookingCreate(BaseModel):
    contact_id: int
    booking_type_id: int
    scheduled_at: datetime
    notes: Optional[str] = None

class MessageCreate(BaseModel):
    conversation_id: int
    content: str
    channel: str  # 'email' or 'sms'

class InventoryCreate(BaseModel):
    item_name: str
    quantity: int
    low_stock_threshold: int = 5
    unit: str = "units"
    used_per_booking: int = 0

# ===== HELPER FUNCTIONS =====

def get_workspace_id(x_workspace_id: Optional[str] = Header(None)) -> int:
    """Extract workspace ID from header"""
    if not x_workspace_id:
        return 1  # Default to demo workspace
    return int(x_workspace_id)

def get_user_role(x_user_role: Optional[str] = Header(None)) -> str:
    """Extract user role from header"""
    return x_user_role or "owner"

def check_permission(role: str, required_role: str):
    """Check if user has required permission"""
    if role not in ['owner', 'staff']:
        raise HTTPException(status_code=403, detail="Invalid role")
    if required_role == 'owner' and role != 'owner':
        raise HTTPException(status_code=403, detail="Owner access required")

# ===== API ENDPOINTS =====

@app.get("/api/health")
def health_check():
    """Health check endpoint"""
    try:
        with get_db() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT COUNT(*) FROM workspaces")
            return {
                "status": "healthy",
                "database": "connected",
                "timestamp": datetime.now().isoformat()
            }
    except Exception as e:
        return {
            "status": "error",
            "database": "disconnected",
            "error": str(e)
        }

# ===== WORKSPACE ENDPOINTS =====

@app.post("/api/workspaces")
def create_workspace(workspace: WorkspaceCreate):
    """Step 1: Create workspace (onboarding)"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO workspaces (business_name, address, timezone, contact_email, onboarding_step)
            VALUES (%s, %s, %s, %s, 1)
            RETURNING id, business_name, onboarding_step, created_at
        """, (workspace.business_name, workspace.address, workspace.timezone, workspace.contact_email))
        result = cursor.fetchone()
        return {"workspace": dict(result)}

@app.get("/api/workspaces/{workspace_id}")
def get_workspace(workspace_id: int):
    """Get workspace details"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM workspaces WHERE id = %s", (workspace_id,))
        result = cursor.fetchone()
        if not result:
            raise HTTPException(status_code=404, detail="Workspace not found")
        return {"workspace": dict(result)}

@app.patch("/api/workspaces/{workspace_id}/onboarding")
def update_onboarding_step(workspace_id: int, step: int):
    """Update onboarding progress"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            UPDATE workspaces SET onboarding_step = %s, updated_at = NOW()
            WHERE id = %s
            RETURNING onboarding_step
        """, (step, workspace_id))
        result = cursor.fetchone()
        return {"onboarding_step": result['onboarding_step']}

@app.post("/api/workspaces/{workspace_id}/activate")
def activate_workspace(workspace_id: int):
    """Step 8: Activate workspace"""
    with get_db() as conn:
        cursor = conn.cursor()
        
        # Verify requirements
        cursor.execute("SELECT * FROM integrations WHERE workspace_id = %s AND is_active = TRUE", (workspace_id,))
        integrations = cursor.fetchall()
        
        cursor.execute("SELECT * FROM booking_types WHERE workspace_id = %s", (workspace_id,))
        booking_types = cursor.fetchall()
        
        if len(integrations) < 1:
            raise HTTPException(status_code=400, detail="At least one communication channel required")
        if len(booking_types) < 1:
            raise HTTPException(status_code=400, detail="At least one booking type required")
        
        # Activate workspace
        cursor.execute("""
            UPDATE workspaces SET is_active = TRUE, onboarding_step = 8, updated_at = NOW()
            WHERE id = %s
            RETURNING is_active, onboarding_step
        """, (workspace_id,))
        result = cursor.fetchone()
        return {"message": "Workspace activated!", "workspace": dict(result)}

# ===== INTEGRATION ENDPOINTS =====

@app.get("/api/integrations")
def get_integrations(workspace_id: int = Depends(get_workspace_id)):
    """Get all integrations for workspace"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT * FROM integrations 
            WHERE workspace_id = %s 
            ORDER BY type
        """, (workspace_id,))
        results = cursor.fetchall()
        return {"integrations": [dict(r) for r in results]}

@app.post("/api/integrations")
def create_integration(
    type: str,
    provider: str,
    workspace_id: int = Depends(get_workspace_id)
):
    """Create/activate integration"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO integrations (workspace_id, type, provider, is_active)
            VALUES (%s, %s, %s, TRUE)
            ON CONFLICT DO NOTHING
            RETURNING *
        """, (workspace_id, type, provider))
        result = cursor.fetchone()
        
        if not result:
            # Update existing
            cursor.execute("""
                UPDATE integrations 
                SET is_active = TRUE, last_sync = NOW()
                WHERE workspace_id = %s AND type = %s
                RETURNING *
            """, (workspace_id, type))
            result = cursor.fetchone()
        
        return {"integration": dict(result)}

# ===== CONTACT ENDPOINTS =====

@app.get("/api/contacts")
def get_contacts(
    status: Optional[str] = None,
    workspace_id: int = Depends(get_workspace_id)
):
    """Get all contacts with optional status filter"""
    with get_db() as conn:
        cursor = conn.cursor()
        if status:
            cursor.execute("""
                SELECT * FROM contacts 
                WHERE workspace_id = %s AND status = %s 
                ORDER BY created_at DESC
            """, (workspace_id, status))
        else:
            cursor.execute("""
                SELECT * FROM contacts 
                WHERE workspace_id = %s 
                ORDER BY created_at DESC
            """, (workspace_id,))
        results = cursor.fetchall()
        return {"contacts": [dict(r) for r in results]}

@app.post("/api/contacts")
def create_contact(contact: ContactCreate, workspace_id: int = Depends(get_workspace_id)):
    """Create new contact (from contact form)"""
    with get_db() as conn:
        cursor = conn.cursor()
        
        # Create contact
        cursor.execute("""
            INSERT INTO contacts (workspace_id, name, email, phone, source, notes)
            VALUES (%s, %s, %s, %s, 'contact_form', %s)
            RETURNING *
        """, (workspace_id, contact.name, contact.email, contact.phone, contact.message))
        new_contact = cursor.fetchone()
        
        # Create conversation
        cursor.execute("""
            INSERT INTO conversations (workspace_id, contact_id, status)
            VALUES (%s, %s, 'open')
            RETURNING id
        """, (workspace_id, new_contact['id']))
        conversation = cursor.fetchone()
        
        # Send welcome message (simulated)
        cursor.execute("""
            INSERT INTO messages (conversation_id, sender_type, channel, content, direction, status)
            VALUES (%s, 'automated', 'email', %s, 'outbound', 'sent')
        """, (conversation['id'], f"Hi {contact.name}! Thanks for reaching out. We'll get back to you shortly."))
        
        # Log automation
        cursor.execute("""
            INSERT INTO automation_logs (workspace_id, event_type, action_type, target_id, status, executed_at)
            VALUES (%s, 'contact_created', 'send_welcome_email', %s, 'completed', NOW())
        """, (workspace_id, new_contact['id']))
        
        return {
            "message": "Contact created and welcome message sent",
            "contact": dict(new_contact),
            "conversation_id": conversation['id']
        }

# ===== CONVERSATION/INBOX ENDPOINTS =====

@app.get("/api/inbox")
def get_inbox(workspace_id: int = Depends(get_workspace_id)):
    """Get unified inbox (all conversations)"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT 
                c.id,
                c.status,
                c.last_message_at,
                cont.name as contact_name,
                cont.email as contact_email,
                (SELECT COUNT(*) FROM messages WHERE conversation_id = c.id) as message_count,
                (SELECT content FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message
            FROM conversations c
            JOIN contacts cont ON c.contact_id = cont.id
            WHERE c.workspace_id = %s
            ORDER BY c.last_message_at DESC
        """, (workspace_id,))
        results = cursor.fetchall()
        return {"conversations": [dict(r) for r in results]}

@app.get("/api/conversations/{conversation_id}/messages")
def get_conversation_messages(conversation_id: int):
    """Get all messages in a conversation"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT * FROM messages 
            WHERE conversation_id = %s 
            ORDER BY created_at ASC
        """, (conversation_id,))
        results = cursor.fetchall()
        return {"messages": [dict(r) for r in results]}

@app.post("/api/conversations/{conversation_id}/messages")
def send_message(conversation_id: int, message: MessageCreate):
    """Send message in conversation (staff reply)"""
    with get_db() as conn:
        cursor = conn.cursor()
        
        # Insert message
        cursor.execute("""
            INSERT INTO messages (conversation_id, sender_type, channel, content, direction, status)
            VALUES (%s, 'staff', %s, %s, 'outbound', 'sent')
            RETURNING *
        """, (conversation_id, message.channel, message.content))
        new_message = cursor.fetchone()
        
        # Update conversation timestamp
        cursor.execute("""
            UPDATE conversations SET last_message_at = NOW() WHERE id = %s
        """, (conversation_id,))
        
        # Pause automation (when staff replies)
        cursor.execute("""
            INSERT INTO automation_logs (workspace_id, event_type, action_type, target_id, status, executed_at)
            VALUES (
                (SELECT workspace_id FROM conversations WHERE id = %s),
                'staff_replied',
                'pause_automation',
                %s,
                'completed',
                NOW()
            )
        """, (conversation_id, conversation_id))
        
        return {"message": dict(new_message)}

# ===== BOOKING TYPE ENDPOINTS =====

@app.get("/api/booking-types")
def get_booking_types(workspace_id: int = Depends(get_workspace_id)):
    """Get all booking types"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT * FROM booking_types 
            WHERE workspace_id = %s AND is_active = TRUE
            ORDER BY name
        """, (workspace_id,))
        results = cursor.fetchall()
        return {"booking_types": [dict(r) for r in results]}

@app.post("/api/booking-types")
def create_booking_type(
    booking_type: BookingTypeCreate,
    workspace_id: int = Depends(get_workspace_id),
    role: str = Depends(get_user_role)
):
    """Create booking type (owner only)"""
    check_permission(role, 'owner')
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO booking_types (workspace_id, name, duration_minutes, location, description)
            VALUES (%s, %s, %s, %s, %s)
            RETURNING *
        """, (workspace_id, booking_type.name, booking_type.duration_minutes, 
              booking_type.location, booking_type.description))
        result = cursor.fetchone()
        return {"booking_type": dict(result)}

# ===== BOOKING ENDPOINTS =====

@app.get("/api/bookings")
def get_bookings(
    status: Optional[str] = None,
    workspace_id: int = Depends(get_workspace_id)
):
    """Get all bookings with optional status filter"""
    with get_db() as conn:
        cursor = conn.cursor()
        if status:
            cursor.execute("""
                SELECT 
                    b.id,
                    b.scheduled_at,
                    b.status,
                    b.notes,
                    b.created_at,
                    c.name as contact_name,
                    c.email as contact_email,
                    c.phone as contact_phone,
                    bt.name as booking_type,
                    bt.duration_minutes,
                    bt.location
                FROM bookings b
                JOIN contacts c ON b.contact_id = c.id
                JOIN booking_types bt ON b.booking_type_id = bt.id
                WHERE b.workspace_id = %s AND b.status = %s
                ORDER BY b.scheduled_at ASC
            """, (workspace_id, status))
        else:
            cursor.execute("""
                SELECT 
                    b.id,
                    b.scheduled_at,
                    b.status,
                    b.notes,
                    b.created_at,
                    c.name as contact_name,
                    c.email as contact_email,
                    c.phone as contact_phone,
                    bt.name as booking_type,
                    bt.duration_minutes,
                    bt.location
                FROM bookings b
                JOIN contacts c ON b.contact_id = c.id
                JOIN booking_types bt ON b.booking_type_id = bt.id
                WHERE b.workspace_id = %s
                ORDER BY b.scheduled_at ASC
            """, (workspace_id,))
        results = cursor.fetchall()
        return {"bookings": [dict(r) for r in results]}

@app.post("/api/bookings")
def create_booking(
    booking: BookingCreate,
    workspace_id: int = Depends(get_workspace_id)
):
    """Create new booking (from public booking page or staff)"""
    with get_db() as conn:
        cursor = conn.cursor()
        
        # Create booking
        cursor.execute("""
            INSERT INTO bookings (workspace_id, contact_id, booking_type_id, scheduled_at, notes, status)
            VALUES (%s, %s, %s, %s, %s, 'confirmed')
            RETURNING *
        """, (workspace_id, booking.contact_id, booking.booking_type_id, booking.scheduled_at, booking.notes))
        new_booking = cursor.fetchone()
        
        # Send confirmation (simulated)
        cursor.execute("""
            INSERT INTO automation_logs (workspace_id, event_type, action_type, target_id, status, executed_at)
            VALUES (%s, 'booking_created', 'send_confirmation_email', %s, 'completed', NOW())
        """, (workspace_id, new_booking['id']))
        
        # Get linked forms and create submissions
        cursor.execute("""
            SELECT f.* FROM forms f
            JOIN booking_forms bf ON f.id = bf.form_id
            WHERE bf.booking_type_id = %s
        """, (booking.booking_type_id,))
        forms = cursor.fetchall()
        
        for form in forms:
            cursor.execute("""
                INSERT INTO form_submissions (form_id, booking_id, contact_id, status, due_date)
                VALUES (%s, %s, %s, 'pending', %s)
            """, (form['id'], new_booking['id'], booking.contact_id, booking.scheduled_at - timedelta(days=1)))
            
            # Send form automatically
            cursor.execute("""
                INSERT INTO automation_logs (workspace_id, event_type, action_type, target_id, status, executed_at)
                VALUES (%s, 'booking_created', 'send_form', %s, 'completed', NOW())
            """, (workspace_id, new_booking['id']))
        
        return {
            "message": "Booking created, confirmation sent, and forms dispatched",
            "booking": dict(new_booking),
            "forms_sent": len(forms)
        }

@app.patch("/api/bookings/{booking_id}")
def update_booking_status(booking_id: int, status: str):
    """Update booking status"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            UPDATE bookings SET status = %s, updated_at = NOW()
            WHERE id = %s
            RETURNING *
        """, (status, booking_id))
        result = cursor.fetchone()
        if not result:
            raise HTTPException(status_code=404, detail="Booking not found")
        return {"booking": dict(result)}

# ===== INVENTORY ENDPOINTS =====

@app.get("/api/inventory")
def get_inventory(workspace_id: int = Depends(get_workspace_id)):
    """Get all inventory items"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT 
                i.*,
                CASE 
                    WHEN i.quantity <= i.low_stock_threshold THEN 'low'
                    WHEN i.quantity <= (i.low_stock_threshold / 2) THEN 'critical'
                    ELSE 'ok'
                END as stock_status
            FROM inventory i
            WHERE workspace_id = %s
            ORDER BY item_name
        """, (workspace_id,))
        results = cursor.fetchall()
        return {"inventory": [dict(r) for r in results]}

@app.post("/api/inventory")
def create_inventory_item(
    item: InventoryCreate,
    workspace_id: int = Depends(get_workspace_id),
    role: str = Depends(get_user_role)
):
    """Create inventory item (owner only)"""
    check_permission(role, 'owner')
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO inventory (workspace_id, item_name, quantity, low_stock_threshold, unit, used_per_booking)
            VALUES (%s, %s, %s, %s, %s, %s)
            RETURNING *
        """, (workspace_id, item.item_name, item.quantity, item.low_stock_threshold, item.unit, item.used_per_booking))
        result = cursor.fetchone()
        return {"inventory_item": dict(result)}

@app.patch("/api/inventory/{item_id}")
def update_inventory_quantity(item_id: int, quantity: int):
    """Update inventory quantity"""
    with get_db() as conn:
        cursor = conn.cursor()
        
        # Update quantity
        cursor.execute("""
            UPDATE inventory SET quantity = %s, updated_at = NOW()
            WHERE id = %s
            RETURNING *
        """, (quantity, item_id))
        result = cursor.fetchone()
        
        # Check if alert needed
        if result['quantity'] <= result['low_stock_threshold']:
            cursor.execute("""
                INSERT INTO inventory_alerts (inventory_id, alert_type, threshold_crossed, notified_at)
                VALUES (%s, 'low_stock', %s, NOW())
            """, (item_id, result['quantity']))
            
            cursor.execute("""
                INSERT INTO automation_logs (workspace_id, event_type, action_type, target_id, status, executed_at)
                VALUES (%s, 'inventory_low', 'send_alert', %s, 'completed', NOW())
            """, (result['workspace_id'], item_id))
        
        return {"inventory_item": dict(result)}

# ===== DASHBOARD ENDPOINTS =====

@app.get("/api/dashboard")
def get_dashboard(workspace_id: int = Depends(get_workspace_id)):
    """Get dashboard overview"""
    with get_db() as conn:
        cursor = conn.cursor()
        
        # Today's bookings
        cursor.execute("""
            SELECT COUNT(*) as count FROM bookings 
            WHERE workspace_id = %s AND DATE(scheduled_at) = CURRENT_DATE
        """, (workspace_id,))
        todays_bookings = cursor.fetchone()['count']
        
        # Upcoming bookings
        cursor.execute("""
            SELECT COUNT(*) as count FROM bookings 
            WHERE workspace_id = %s AND scheduled_at > NOW() AND status != 'cancelled'
        """, (workspace_id,))
        upcoming_bookings = cursor.fetchone()['count']
        
        # New inquiries
        cursor.execute("""
            SELECT COUNT(*) as count FROM contacts 
            WHERE workspace_id = %s AND status = 'new'
        """, (workspace_id,))
        new_inquiries = cursor.fetchone()['count']
        
        # Open conversations
        cursor.execute("""
            SELECT COUNT(*) as count FROM conversations 
            WHERE workspace_id = %s AND status = 'open'
        """, (workspace_id,))
        open_conversations = cursor.fetchone()['count']
        
        # Pending forms
        cursor.execute("""
            SELECT COUNT(*) as count FROM form_submissions 
            WHERE form_id IN (SELECT id FROM forms WHERE workspace_id = %s) 
            AND status = 'pending'
        """, (workspace_id,))
        pending_forms = cursor.fetchone()['count']
        
        # Overdue forms
        cursor.execute("""
            SELECT COUNT(*) as count FROM form_submissions 
            WHERE form_id IN (SELECT id FROM forms WHERE workspace_id = %s) 
            AND status = 'pending' AND due_date < NOW()
        """, (workspace_id,))
        overdue_forms = cursor.fetchone()['count']
        
        # Low stock items
        cursor.execute("""
            SELECT COUNT(*) as count FROM inventory 
            WHERE workspace_id = %s AND quantity <= low_stock_threshold
        """, (workspace_id,))
        low_stock_items = cursor.fetchone()['count']
        
        # Recent alerts
        cursor.execute("""
            SELECT 'inventory' as type, ia.created_at, i.item_name as message
            FROM inventory_alerts ia
            JOIN inventory i ON ia.inventory_id = i.id
            WHERE i.workspace_id = %s AND ia.is_resolved = FALSE
            ORDER BY ia.created_at DESC
            LIMIT 5
        """, (workspace_id,))
        alerts = cursor.fetchall()
        
        return {
            "overview": {
                "todays_bookings": todays_bookings,
                "upcoming_bookings": upcoming_bookings,
                "new_inquiries": new_inquiries,
                "open_conversations": open_conversations,
                "pending_forms": pending_forms,
                "overdue_forms": overdue_forms,
                "low_stock_items": low_stock_items
            },
            "alerts": [dict(a) for a in alerts]
        }

# ===== AUTOMATION LOG ENDPOINTS =====

@app.get("/api/automation-logs")
def get_automation_logs(workspace_id: int = Depends(get_workspace_id)):
    """Get recent automation logs"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT * FROM automation_logs 
            WHERE workspace_id = %s 
            ORDER BY created_at DESC 
            LIMIT 50
        """, (workspace_id,))
        results = cursor.fetchall()
        return {"logs": [dict(r) for r in results]}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
