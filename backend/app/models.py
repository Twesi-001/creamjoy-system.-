from backend.app.database import execute_query, execute_insert, execute_update


class Customer:
    @staticmethod
    def get_all():
        return execute_query("""
            SELECT 
                customer_id, 
                customer_name as name, 
                location, 
                training_phone as phone, 
                customer_type, 
                notes,
                created_at
            FROM customers 
            ORDER BY customer_name
        """)
    
    @staticmethod
    def get_by_id(customer_id):
        result = execute_query("SELECT * FROM customers WHERE customer_id = %s", (customer_id,))
        return result[0] if result else None


class Delivery:
    @staticmethod
    def get_all():
        return execute_query("""
            SELECT d.*, s.name as staff_name, c.name as customer_name
            FROM deliveries d
            JOIN staff s ON d.staff_id = s.staff_id
            JOIN orders o ON d.order_id = o.order_id
            JOIN customers c ON o.customer_id = c.customer_id
            ORDER BY d.delivery_date DESC
        """)
    
    @staticmethod
    def update_status(delivery_id, status):
        return execute_update("""
            UPDATE deliveries SET status = %s WHERE delivery_id = %s
        """, (status, delivery_id))


class Inventory:
    @staticmethod
    def get_all():
        return execute_query("""
            SELECT *, 
                   (current_stock < minimum_stock) as low_stock
            FROM raw_materials
            ORDER BY material_name
        """)
    
    @staticmethod
    def update_stock(material_id, quantity):
        return execute_update("""
            UPDATE raw_materials 
            SET current_stock = current_stock - %s 
            WHERE material_id = %s AND current_stock >= %s
        """, (quantity, material_id, quantity))
    
    @staticmethod
    def add_stock(material_id, quantity):
        return execute_update("""
            UPDATE raw_materials 
            SET current_stock = current_stock + %s 
            WHERE material_id = %s
        """, (quantity, material_id))


class Staff:
    @staticmethod
    def get_all():
        return execute_query("""
            SELECT 
                staff_id,
                name,
                email,
                role,
                phone,
                status,
                created_at
            FROM staff
            WHERE status = 'active'
            ORDER BY name
        """)
    
    @staticmethod
    def get_by_id(staff_id):
        result = execute_query("""
            SELECT 
                staff_id,
                name,
                email,
                role,
                phone,
                status,
                created_at
            FROM staff
            WHERE staff_id = %s
        """, (staff_id,))
        return result[0] if result else None
    
    @staticmethod
    def create(name, email, password_hash, role='delivery', phone=None):
        return execute_insert("""
            INSERT INTO staff (name, email, password_hash, role, phone)
            VALUES (%s, %s, %s, %s, %s)
        """, (name, email, password_hash, role, phone))
    
    @staticmethod
    def update(staff_id, name=None, email=None, role=None, phone=None, status=None):
        updates = []
        params = []
        
        if name is not None:
            updates.append("name = %s")
            params.append(name)
        if email is not None:
            updates.append("email = %s")
            params.append(email)
        if role is not None:
            updates.append("role = %s")
            params.append(role)
        if phone is not None:
            updates.append("phone = %s")
            params.append(phone)
        if status is not None:
            updates.append("status = %s")
            params.append(status)
        
        if not updates:
            return 0
        
        params.append(staff_id)
        return execute_update(f"""
            UPDATE staff 
            SET {', '.join(updates)}
            WHERE staff_id = %s
        """, params)
    
    @staticmethod
    def delete(staff_id):
        return execute_update("DELETE FROM staff WHERE staff_id = %s", (staff_id,))
    
    @staticmethod
    def update_password(staff_id, password_hash):
        return execute_update("""
            UPDATE staff 
            SET password_hash = %s 
            WHERE staff_id = %s
        """, (password_hash, staff_id))
    
    @staticmethod
    def get_by_email(email):
        result = execute_query("""
            SELECT 
                staff_id,
                name,
                email,
                password_hash,
                role,
                phone,
                status,
                created_at
            FROM staff
            WHERE email = %s
        """, (email,))
        return result[0] if result else None
    
    @staticmethod
    def update_last_login(staff_id):
        return execute_update("""
            UPDATE staff 
            SET last_login = CURRENT_TIMESTAMP 
            WHERE staff_id = %s
        """, (staff_id,))


class Order:
    @staticmethod
    def get_all():
        return execute_query("""
            SELECT 
                o.order_id,
                o.order_number,
                o.order_date,
                o.status,
                o.total_amount,
                c.name as customer_name,
                c.location as customer_location
            FROM orders o
            JOIN customers c ON o.customer_id = c.customer_id
            ORDER BY o.order_date DESC
        """)
    
    @staticmethod
    def get_by_id(order_id):
        result = execute_query("""
            SELECT 
                o.*,
                c.name as customer_name,
                c.location as customer_location
            FROM orders o
            JOIN customers c ON o.customer_id = c.customer_id
            WHERE o.order_id = %s
        """, (order_id,))
        return result[0] if result else None


class Product:
    @staticmethod
    def get_all():
        return execute_query("""
            SELECT 
                p.product_id,
                p.flavour_id,
                p.size_id,
                f.flavour_name,
                s.size_name,
                p.unit_price,
                p.created_at
            FROM products p
            JOIN flavours f ON p.flavour_id = f.flavour_id
            JOIN pack_sizes s ON p.size_id = s.size_id
            ORDER BY f.flavour_name, s.size_name
        """)
    
    @staticmethod
    def get_by_id(product_id):
        result = execute_query("""
            SELECT 
                p.product_id,
                p.flavour_id,
                p.size_id,
                f.flavour_name,
                s.size_name,
                p.unit_price,
                p.created_at
            FROM products p
            JOIN flavours f ON p.flavour_id = f.flavour_id
            JOIN pack_sizes s ON p.size_id = s.size_id
            WHERE p.product_id = %s
        """, (product_id,))
        return result[0] if result else None


class Supplier:
    @staticmethod
    def get_all():
        return execute_query("""
            SELECT 
                supplier_id,
                supplier_name,
                contact_person,
                phone,
                email,
                location,
                notes,
                created_at
            FROM suppliers
            ORDER BY supplier_name
        """)
    
    @staticmethod
    def get_by_id(supplier_id):
        result = execute_query("""
            SELECT 
                supplier_id,
                supplier_name,
                contact_person,
                phone,
                email,
                location,
                notes,
                created_at
            FROM suppliers
            WHERE supplier_id = %s
        """, (supplier_id,))
        return result[0] if result else None


class Batch:
    @staticmethod
    def get_all():
        return execute_query("""
            SELECT 
                b.batch_id,
                b.batch_number,
                b.batch_date,
                b.total_units,
                b.status,
                b.created_at
            FROM batches b
            ORDER BY b.batch_date DESC
        """)
    
    @staticmethod
    def get_by_id(batch_id):
        result = execute_query("""
            SELECT 
                b.batch_id,
                b.batch_number,
                b.batch_date,
                b.total_units,
                b.status,
                b.created_at
            FROM batches b
            WHERE b.batch_id = %s
        """, (batch_id,))
        return result[0] if result else None


class RawMaterial:
    @staticmethod
    def get_all():
        return execute_query("""
            SELECT 
                r.material_id,
                r.material_name,
                r.unit,
                r.cost_per_unit_ugx,
                r.current_stock,
                r.minimum_stock,
                r.last_restocked,
                r.supplier_id,
                s.supplier_name
            FROM raw_materials r
            LEFT JOIN suppliers s ON r.supplier_id = s.supplier_id
            ORDER BY r.material_name
        """)
    
    @staticmethod
    def get_by_id(material_id):
        result = execute_query("""
            SELECT 
                r.material_id,
                r.material_name,
                r.unit,
                r.cost_per_unit_ugx,
                r.current_stock,
                r.minimum_stock,
                r.last_restocked,
                r.supplier_id,
                s.supplier_name
            FROM raw_materials r
            LEFT JOIN suppliers s ON r.supplier_id = s.supplier_id
            WHERE r.material_id = %s
        """, (material_id,))
        return result[0] if result else None
    
    @staticmethod
    def update_stock(material_id, quantity):
        return execute_update("""
            UPDATE raw_materials 
            SET current_stock = current_stock - %s,
                last_restocked = CURRENT_DATE
            WHERE material_id = %s AND current_stock >= %s
        """, (quantity, material_id, quantity))
    
    @staticmethod
    def add_stock(material_id, quantity):
        return execute_update("""
            UPDATE raw_materials 
            SET current_stock = current_stock + %s,
                last_restocked = CURRENT_DATE
            WHERE material_id = %s
        """, (quantity, material_id))
