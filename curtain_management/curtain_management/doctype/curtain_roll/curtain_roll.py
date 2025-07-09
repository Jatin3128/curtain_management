# Copyright (c) 2025, Jatin Sarna and contributors
# For license information, please see license.txt

from curtain_management.integration.sales.quotation import add_item_to_list
import frappe
from frappe.utils import flt
from frappe import _
from frappe.model.document import Document


class CurtainRoll(Document):
	def validate(Document):
		Document.calculation = []
		total = 0 
		for item in Document.items:
			tube = 0
			bottom = 0
			fabric = 0 
			if not item.motor:
				tube = flt(item.width) - 3
				bottom = flt(item.width) - 3
				fabric = flt(item.width) - 3.5
			else:
				tube = flt(item.width) - 5
				bottom = flt(item.width) - 5.5
				fabric = flt(item.width) - 6

			Document.append("calculation", {"tube":tube,"bottom":bottom,"fabric":fabric})
			total += ((item.width*item.height/100)*item.qty)/100
                  
	
	def before_submit(self):
		item_list = bom_item(self)
		self.bom_items = []
		self.bom_items = []
		for item in item_list:
			self.append("bom_items", {
				"finish_good": self.doctype,
				"item_code": item.get("item_code"),
				"qty": item.get("qty")
			})
		self.db_update()
		
		
        
			
		
@frappe.whitelist()
def get_address(address):
		address_doc = frappe.get_doc("Address", address)
		address_dict = f"""{address_doc.address_line1}, {address_doc.address_line2} <br>{address_doc.city}, {address_doc.state}, {address_doc.country}, {address_doc.pincode}"""
		
		if address_doc.phone:
			address_dict += f"<br><b> Phone :</b> {address_doc.phone}"
		if address_doc.email_id:
			address_dict += f"<br><b> Email :</b> {address_doc.email_id}"
		return address_dict
		
@frappe.whitelist()
def create_quotation(doc):
	try:	
		doc = frappe.parse_json(doc)
		
		quotation = frappe.new_doc("Quotation")
		quotation.quotation_to = "Customer"
		quotation.party_name = doc.customer
		quotation.customer_address = doc.address
		quotation.shipping_address_name = doc.address
		quotation.custom_sales_person = doc.sales_person
		quotation.custom_phone_no = doc.phone_no

		for item in doc.finish_goods:
			
			quotation.append("items", {
				"item_code": item.get("finish_goods"),
				"qty": item.get("qty"),
				"description": item.get("description") or "",
				"rate": (flt(item.get("amount"))/ flt(item.get("qty"))) if item.get("amount") else 0,
				"amount": item.get("amount"),
				"custom_production_order": doc.name,
				"custom_production_order_type": doc.doctype
			})
		

		quotation.save(ignore_permissions=True)
		return {"status": "success", "quotation": quotation.name}
	except Exception as e:
		frappe.log_error(f"{e},/n {frappe.get_traceback()}", _("Failed to create Quotation"))
		frappe.throw(_("Failed to create Quotation"))


def bom_item(doc):
	try:
		item_list = get_initial_item_list(doc.doctype)
		consolidated_items = consolidate_items(doc, item_list)
		print(consolidated_items)
		return consolidated_items
		

	except Exception as e: 
		frappe.log_error(frappe.get_traceback(), _("Error in create_bom"))
		frappe.throw(_("Error in create_bom"))

def get_production_order(production_doctype, production_order):
    po_doc = frappe.get_doc(production_doctype, production_order)
    if not po_doc:
        frappe.throw(_(f"{production_doctype} not found"))
    return po_doc

def get_initial_item_list(production_doctype):
    settings = frappe.get_doc("Curtain Management Settings")
    return [{"item_code": item.item_code,"qty":0} for item in settings.item_map_curtain_roll]

def consolidate_items(po_doc, item_list):
	for item in po_doc.items:
		if po_doc.get("item_calculations") != "Product Wise":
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
			i["qty"] += item.chain_qty/100
		elif i["item_code"] == item.double_sided_tape:
			i["qty"] += item.double_sided_tape_qty
		elif i["item_code"] == item.bottom_lock:
			i["qty"] += item.bottom_lock_qty
		# elif i["item_code"] == item.tube:
		#     i["qty"] += item.tube_qty * item.qty
		elif i["item_code"] == item.fabric:
			i["qty"] += item.fabric_qty
		elif i["item_code"] == item.bottom:
			i["qty"] += item.bottom_qty/100 * item.qty
		elif i["item_code"] == item.tape:
			i["qty"] += item.tape_qty
		elif i["item_code"] == item.macroni_pipe:
			i["qty"] += item.macroni_pipe_qty
		elif i["item_code"] == item.plastic_chain_lock:
			i["qty"] += item.plastic_chain_lock_qty
		elif i["item_code"] == item.metal_chain_lock:
			i["qty"] += item.metal_chain_lock_qty
            
@frappe.whitelist()
def create_cash_challan(production_order_type, production_order, source_warehouse):
	try:
		doc = frappe.get_doc(production_order_type, production_order)

		challan = frappe.new_doc("Cash Challan")
		challan.customer = doc.customer
		challan.address = doc.address
		challan.display_address = doc.display_address
		challan.production_order_type = production_order_type
		challan.production_order = production_order
		challan.date = doc.date

		# Handle finish_goods or items based on doctype's structure
		if doc.get("finish_goods"):
			for item in doc.finish_goods:
				challan.append("items", {
					"item_code": item.get("finish_goods"),
					"qty": item.get("qty"),
					"source_warehouse":source_warehouse,
					"amount": item.get("amount"),
					"rate": (flt(item.get("amount")) / flt(item.get("qty"))) if item.get("amount") else 0,
				})

		challan.insert(ignore_permissions=True)

		return {
			"status": "success",
			"name": challan.name
		}

	except Exception as e:
		frappe.log_error(frappe.get_traceback(), "Cash Challan Creation Failed")
		return {
			"status": "failed",
			"message": str(e)
		}

