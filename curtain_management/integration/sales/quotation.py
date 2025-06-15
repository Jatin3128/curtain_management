import frappe
from frappe import _

# TODO : fix the logic as per the BOM item table in every doctype

@frappe.whitelist()
def create_bom(production_order, production_doctype):
    """
    Creates BOM for production order
    
    Args: 
    production_order:(any production order from curatin management),
    production_doctype: curtain doctype
    """
    try:
        # TODO put a check if there is already a BOM created for this production order

        po_doc = get_production_order(production_doctype, production_order)
        item_list = get_bom_item(po_doc)
        print("item_list", item_list)
        
        for item in item_list:
            bom = create_bom_doc(po_doc, item)
        return {"status": "success", "bom": bom.name}
    except Exception as e:
        frappe.log_error(frappe.get_traceback(), _("Error in create_bom"))
        frappe.throw(_("Error in create_bom"))

def create_bom_doc(po_doc, finish_good_items):
    """
    Create BOM document based on production order and item list
    """
    try:
        bom = frappe.new_doc("BOM")
        bom.item = list(finish_good_items.keys())[0]
        print("bom.item", bom.item)
        bom.custom_type_of_curtain = po_doc.doctype
        bom.custom_production_link = po_doc.name
        if po_doc.quotation:
            bom.custom_quotation = po_doc.quotation
        else:
            bom.custom_quotation = ""
        bom.quantity = sum(item.qty for item in po_doc.finish_goods if item.finish_goods == bom.item)
        for item in finish_good_items[bom.item]:
            bom.append("items", {
                "item_code":item["item_code"],
                "qty":item["qty"]
            })
            
        bom.save()
        return bom  
    except Exception as e:
        frappe.log_error(frappe.get_traceback(), _("Error in create_bom_doc"))
        frappe.throw(_("Error in create_bom_doc"))

def get_bom_item(po_doc):
    """
    Get BOM item list based on production order type
    """
    item_dict = {}
    print("po_doc.bom_items", po_doc.bom_items)
    for item in po_doc.bom_items:
        # Check if the finish_good already exists in the dictionary
        if item.finish_good not in item_dict:
            item_dict[item.finish_good] = []

        # Check if the item_code already exists under the finish_good
        existing_item = next((i for i in item_dict[item.finish_good] if i["item_code"] == item.item_code), None)
        if existing_item:
            # Update the quantity if the item_code exists
            existing_item["qty"] += item.qty
        else:
            # Add a new entry if the item_code does not exist
            item_dict[item.finish_good].append({"item_code": item.item_code, "qty": item.qty})

    # Convert the dictionary back to a list format
    item_list = [{finish_good: items} for finish_good, items in item_dict.items()]
    return item_list

def get_production_order(production_doctype, production_order):
    po_doc = frappe.get_doc(production_doctype, production_order)
    if not po_doc:
        frappe.throw(_(f"{production_doctype} not found"))
    return po_doc

def get_initial_item_list(production_doctype):
    item_map = None
    if production_doctype == "American Curtain":
        item_map = "item_map_american_curtain"
    elif production_doctype == "Track":
        item_map = "item_map_track"
    elif production_doctype == "Curtain Roll":
        item_map = "item_map_curtain_roll"
    elif production_doctype == "Shutter":
        item_map = "item_map_shutter"

    settings = frappe.get_doc("Curtain Management Settings")

    return [{"item_code": item.item_code,"qty":0} for item in settings.item_map]

def consolidate_items(po_doc, item_list):
    for item in po_doc.items:
        add_item_to_list(item.remote, item_list)
        add_item_to_list(item.motor, item_list)
        add_item_to_list(item.chain, item_list)
        update_item_quantities(item, item_list)
    return [item for item in item_list if item.get("qty")]

def add_item_to_list(item_code, item_list):
    if item_code and item_code not in [i["item_code"] for i in item_list]:
        item_list.append({"item_code": item_code, "qty": 0})

def update_item_quantities(item, item_list):
    for i in item_list:
        if i["item_code"] == item.remote:
            i["qty"] += 1
        elif i["item_code"] == item.motor:
            i["qty"] += item.motor_qty
        elif i["item_code"] == item.pipe:
            i["qty"] += (item.width / 100) * item.qty
        elif i["item_code"] == item.machine:
            i["qty"] += item.qty
        elif i["item_code"] == item.chain:
            i["qty"] += item.chain_qty
        elif i["item_code"] == item.double_sided_tape:
            i["qty"] += item.double_sided_tape_qty
        elif i["item_code"] == item.bottom_lock:
            i["qty"] += item.bottom_lock_qty
        # elif i["item_code"] == item.tube:
        #     i["qty"] += item.tube_qty * item.qty
        elif i["item_code"] == item.fabric:
            i["qty"] += item.fabric_qty
        elif i["item_code"] == item.bottom:
            i["qty"] += item.bottom_qty * item.qty
        elif i["item_code"] == item.tape:
            i["qty"] += item.tape_qty
        elif i["item_code"] == item.macroni_pipe:
            i["qty"] += item.macroni_pipe_qty

def create_bom_document(po_doc, consolidated_items):
    bom = frappe.new_doc("BOM")
    bom.item = po_doc.finish_good
    bom.quantity = po_doc.total_sr_mtr
    bom.custom_type_of_curtain = po_doc.doctype
    bom.custom_production_link = po_doc.name

    for item in consolidated_items:
        bom.append("items", {
            "item_code": item["item_code"],
            "qty": item["qty"]
        })
    bom.save()
    return bom


def setting_qoutation_in_production_order(doc, method=None):
    """
    Set Quotation in Production Order
    """
    try:
        po_doc = []  # Initialize po_doc outside the loop
        for row in doc.items:
            if row.custom_production_order_type and row.custom_production_order:
                po = frappe.get_doc(row.custom_production_order_type, row.custom_production_order)
                if po.name in po_doc:
                    continue  # Skip if the production order is already processed
                if not po.quotation:
                    po.quotation = doc.name
                    po.save(ignore_permissions=True)
                    frappe.db.commit()
                    po_doc.append(po.name)  # Add the processed production order to the list
                else:
                    frappe.throw(_(f"Quotation already set in Production Order {po.doctype} - {po.name}"))
    except Exception as e:
        frappe.log_error(frappe.get_traceback(), _("Error in setting_qoutation_in_production_order"))
        frappe.throw(_("Error in setting_qoutation_in_production_order"))
                
           
def cancelling_attached_production_order(doc, method=None):
    """
    Cancelling Attached Production Order
    """
    try:
        for row in doc.items:
            if row.custom_production_order_type and row.custom_production_order:
                po = frappe.get_doc(row.custom_production_order_type, row.custom_production_order)
                if po.quotation == doc.name:
                    po.docstatus = 2
                    po.save(ignore_permissions=True)
                    frappe.db.commit()
    except Exception as e:
        frappe.log_error(frappe.get_traceback(), _("Error in cancelling_attached_production_order"))
        frappe.throw(_("Error in cancelling_attached_production_order"))



def on_save(doc, method=None):
    for item in doc.items:
        if item.custom_production_order_type and item.custom_production_order:
            po = frappe.get_doc(item.custom_production_order_type, item.custom_production_order)
            po.quotation = doc.name
            po.save(ignore_permissions=True)
            frappe.db.commit()