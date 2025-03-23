# Copyright (c) 2025, Jatin Sarna and contributors
# For license information, please see license.txt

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
		quotaion_exist = frappe.db.get_all("Quotation", filters= {"custom_production_link": doc.name, "docstatus": ["<", 2]})
		if quotaion_exist:
			frappe.throw(_(f"Quotation {quotaion_exist[0]['name']} already exist for this production order"))
			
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
				"rate": item.get("rate_per_uom"),
				"custom_production_order": doc.name,
				"custom_production_order_type": doc.doctype
			})
		

		quotation.save(ignore_permissions=True)
		return {"status": "success", "quotation": quotation.name}
	except Exception as e:
		frappe.log_error(f"{e},/n {frappe.get_traceback()}", _("Failed to create Quotation"))
		frappe.throw(_("Failed to create Quotation"))