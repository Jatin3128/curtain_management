# Copyright (c) 2025, Jatin Sarna and contributors
# For license information, please see license.txt

# import frappe

import frappe
from frappe import _
from frappe.model.document import Document

class AmericanTrack(Document):
	def before_submit(self):
		doc = self
		doc.bom_items = []
		for item in doc.finish_goods:
			doc.append("bom_items",{
				"finish_good":item.get("finish_goods"),
					"item_code": item.get("finish_goods"),
					"qty": item.get("qty")
			})
		doc.db_update()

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
				"rate": item.get("rate_per_uom"),
				"custom_production_order": doc.name,
				"custom_production_order_type": doc.doctype
			})
		

		quotation.save(ignore_permissions=True)
		return {"status": "success", "quotation": quotation.name}
	except Exception as e:
		frappe.log_error(f"{e},/n {frappe.get_traceback()}", _("Failed to create Quotation"))
		frappe.throw(_("Failed to create Quotation"))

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
					"source_warehouse":source_warehouse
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
