# Copyright (c) 2025, Jatin Sarna and contributors
# For license information, please see license.txt

import frappe
from frappe import _
from frappe.model.document import Document


class Track(Document):
	def before_save(self):
		doc = self
		doc.finish_goods = []
		for item in doc.items:
			existing_item = next((d for d in doc.finish_goods if d.get("finish_goods") == item.track_type), None)
			if existing_item:
				existing_item.qty += (item.width/100) * item.qty
			else:
				item_doc = frappe.get_doc("Item", item.track_type)
				doc.append("finish_goods", {
					"finish_goods": item.track_type,
					"qty": (item.width/100) * item.qty,
					"uom": item_doc.stock_uom
				})


	def before_submit(self):
		try:
			doc = self
			print(self.bom_items, "this is self")
			cur_setting = frappe.get_doc("Curtain Management Settings")
			bom_items = []
			for item in doc.items:

				for row in cur_setting.item_map_track:
					print (item.get(row.item_key), "this is item", row.item_key)
					if not item.get(row.item_key):
						continue
					existing_item = next((d for d in bom_items if d.get("item_code") == item.get(row.item_key) and d.get("finish_good") == item.get("track_type")) , None)
					if existing_item:
						if row.item_key == "track":
							existing_item["qty"] += item.get(f"{row.item_key}_qty") / 100
						else:
							existing_item["qty"] += item.get(f"{row.item_key}_qty")
					else:
							
						qty = item.get(f"{row.item_key}_qty") / 100 if row.item_key == "track" else item.get(f"{row.item_key}_qty")
						bom_items.append({"finish_good": item.get("track_type"), "item_code": item.get(row.item_key), "qty": qty})
			doc.bom_items = []
			print(bom_items, "this is bom item")
			for item in bom_items:
				doc.append("bom_items", {
					"finish_good": item.get("finish_good"),
					"item_code": item.get("item_code"),
					"qty": item.get("qty")
				})
			doc.db_update()
			
		except Exception as e:
			print(e)
			frappe.log_error(frappe.get_traceback(), "Error in before_submit of Track")
			frappe.throw("Error in before_submit of Track")


		
		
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

