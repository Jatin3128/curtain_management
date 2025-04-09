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
        po_doc = get_production_order(production_doctype, production_order)
        item_list = get_initial_item_list(production_doctype)
        consolidated_items = consolidate_items(po_doc, item_list)
        bom = create_bom_document(po_doc, consolidated_items)
        return {"status": "success", "bom": bom.name}
    
    except Exception as e: 
        frappe.log_error(frappe.get_traceback(), _("Error in create_bom"))
        frappe.throw(_("Error in create_bom"))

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


def setting_qoutation_in_production_order(doc,method=None):
    """
    Set Quotation in Production Order
    """
    try:
        for row in doc.items:
            if row.custom_production_order_type and row.custom_production_order:
                po = frappe.get_doc(row.custom_production_order_type, row.custom_production_order)
                if not po.quotation:
                    po.quotation = doc.name
                    po.save(ignore_permissions=True)
                    frappe.db.commit()  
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