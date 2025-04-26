# Copyright (c) 2025, Jatin Sarna and contributors
# For license information, please see license.txt

import frappe
from frappe import _
from frappe.model.document import Document


class AmericanCurtain(Document):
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
		# quotaion_exist = frappe.db.get_all("Quotation Item", filters= {"custom_production_order": doc.name, "docstatus": ["<", 2]})
		# if quotaion_exist:
		# 	frappe.throw(_(f"Quotation {quotaion_exist[0]['name']} already exist for this production order"))
			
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