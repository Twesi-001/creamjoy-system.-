from datetime import datetime
import pytz

# Uganda timezone (UTC+3)
UGANDA_TZ = pytz.timezone('Africa/Kampala')

def get_uganda_time():
    """Get current time in Uganda timezone"""
    return datetime.now(UGANDA_TZ)

def format_uganda_date(date_obj):
    """Format a date object in Uganda timezone"""
    if date_obj is None:
        return None
    if isinstance(date_obj, str):
        # Parse string to datetime
        try:
            date_obj = datetime.fromisoformat(date_obj.replace('Z', '+00:00'))
        except:
            return date_obj
    
    # Ensure timezone is set
    if date_obj.tzinfo is None:
        date_obj = UGANDA_TZ.localize(date_obj)
    
    # Convert to Uganda time
    uganda_time = date_obj.astimezone(UGANDA_TZ)
    return uganda_time.strftime('%d %b %Y, %I:%M %p EAT')

def format_uganda_date_short(date_obj):
    """Short format for Uganda date"""
    if date_obj is None:
        return None
    if isinstance(date_obj, str):
        try:
            date_obj = datetime.fromisoformat(date_obj.replace('Z', '+00:00'))
        except:
            return date_obj
    
    if date_obj.tzinfo is None:
        date_obj = UGANDA_TZ.localize(date_obj)
    
    uganda_time = date_obj.astimezone(UGANDA_TZ)
    return uganda_time.strftime('%d %b %Y')

def format_uganda_date_time(date_obj):
    """Full date time format for Uganda"""
    if date_obj is None:
        return None
    if isinstance(date_obj, str):
        try:
            date_obj = datetime.fromisoformat(date_obj.replace('Z', '+00:00'))
        except:
            return date_obj
    
    if date_obj.tzinfo is None:
        date_obj = UGANDA_TZ.localize(date_obj)
    
    uganda_time = date_obj.astimezone(UGANDA_TZ)
    return uganda_time.strftime('%A, %d %B %Y, %H:%M')
