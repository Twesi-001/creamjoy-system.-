from datetime import datetime, date
import pytz

# Uganda timezone (UTC+3)
UGANDA_TZ = pytz.timezone('Africa/Kampala')

def get_uganda_time():
    """Get current time in Uganda timezone"""
    return datetime.now(UGANDA_TZ)

def format_uganda_date_short(date_obj):
    """Short format for Uganda date - handles both date and datetime objects"""
    if date_obj is None:
        return None
    
    # If it's a date object (not datetime), convert to datetime
    if isinstance(date_obj, date) and not isinstance(date_obj, datetime):
        date_obj = datetime.combine(date_obj, datetime.min.time())
    
    # If it's a string, try to parse it
    if isinstance(date_obj, str):
        try:
            # Try to parse as datetime with timezone
            date_obj = datetime.fromisoformat(date_obj.replace('Z', '+00:00'))
        except:
            try:
                # Try to parse as date only
                date_obj = datetime.strptime(date_obj, '%Y-%m-%d')
            except:
                return date_obj
    
    # Now it should be a datetime object
    if isinstance(date_obj, datetime):
        # If no timezone, assume UTC
        if date_obj.tzinfo is None:
            date_obj = pytz.UTC.localize(date_obj)
        
        # Convert to Uganda time
        uganda_time = date_obj.astimezone(UGANDA_TZ)
        return uganda_time.strftime('%d %b %Y')  # Only date for short format
    
    return str(date_obj)

def format_uganda_date_time(date_obj):
    """Full date time format for Uganda - shows date and time in Uganda timezone"""
    if date_obj is None:
        return None
    
    # If it's a date object (not datetime), convert to datetime
    if isinstance(date_obj, date) and not isinstance(date_obj, datetime):
        date_obj = datetime.combine(date_obj, datetime.min.time())
    
    # If it's a string, try to parse it
    if isinstance(date_obj, str):
        try:
            # Try to parse as datetime with timezone
            date_obj = datetime.fromisoformat(date_obj.replace('Z', '+00:00'))
        except:
            try:
                # Try to parse as date only
                date_obj = datetime.strptime(date_obj, '%Y-%m-%d')
            except:
                return date_obj
    
    # Now it should be a datetime object
    if isinstance(date_obj, datetime):
        # If no timezone, assume UTC
        if date_obj.tzinfo is None:
            date_obj = pytz.UTC.localize(date_obj)
        
        # Convert to Uganda time
        uganda_time = date_obj.astimezone(UGANDA_TZ)
        # Show date and time in Uganda timezone
        return uganda_time.strftime('%d %b %Y, %I:%M %p')
    
    return str(date_obj)

def format_uganda_full_datetime(date_obj):
    """Full date time with seconds for Uganda"""
    if date_obj is None:
        return None
    
    if isinstance(date_obj, date) and not isinstance(date_obj, datetime):
        date_obj = datetime.combine(date_obj, datetime.min.time())
    
    if isinstance(date_obj, str):
        try:
            date_obj = datetime.fromisoformat(date_obj.replace('Z', '+00:00'))
        except:
            try:
                date_obj = datetime.strptime(date_obj, '%Y-%m-%d')
            except:
                return date_obj
    
    if isinstance(date_obj, datetime):
        if date_obj.tzinfo is None:
            date_obj = pytz.UTC.localize(date_obj)
        
        uganda_time = date_obj.astimezone(UGANDA_TZ)
        return uganda_time.strftime('%A, %d %B %Y, %I:%M:%S %p EAT')
    
    return str(date_obj)

def format_uganda_date(date_obj):
    """Alias for format_uganda_date_time"""
    return format_uganda_date_time(date_obj)
