# Copyright (c) 2025, Jatin Sarna and contributors
# For license information, please see license.txt

import frappe
from frappe.model.document import Document


class Shutter(Document):

	def before_submit(self):
		try:
			doc = self
			print(self.bom_items, "this is self")
			cur_setting = frappe.get_doc("Curtain Management Settings")
			bom_items = []
			for item in doc.items:

				for row in cur_setting.item_map_shutter:
					print (item.get(row.item_key), "this is item", row.item_key)
					if doc.get("item_calculations") == "Product Wise" and (row.item_key == "motor" or row.item_key == "remote"):
						continue
					if not item.get(row.item_key):
						continue
					existing_item = next((d for d in bom_items if d.get("item_code") == item.get(row.item_key)) , None)
					if existing_item:
						existing_item["qty"] += item.get(f"{row.item_key}_qty")
					else:
						bom_items.append({"finish_good": "Shutter", "item_code": item.get(row.item_key), "qty": item.get(f"{row.item_key}_qty")})
					
			doc.bom_items = []
			print(bom_items, "this is bom item")
			for item in bom_items:
				if item.get("item_code") == "Channel":
					print("Channel item found, skipping", item.get("qty"))
				if item.get("qty") <= 0:
					continue
				doc.append("bom_items", {
					"finish_good": "Shutter",
					"item_code": item.get("item_code"),
					"qty": item.get("qty")
				})
			doc.db_update()
			
		except Exception as e:
			print(e)
			frappe.log_error(frappe.get_traceback(), "Error in before_submit of Track")
			frappe.throw("Error in before_submit of Track")

			
