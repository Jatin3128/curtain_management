# Copyright (c) 2025, Jatin Sarna and contributors
# For license information, please see license.txt

import frappe
from frappe.model.document import Document


class Track(Document):
	def before_save(self):
		doc = self
		doc.finish_goods = []
		for item in doc.items:
			existing_item = next((d for d in doc.finish_goods if d.get("finish_goods") == item.track_type), None)
			if existing_item:
				existing_item["qty"] += item.width * item.qty
			else:
				item_doc = frappe.get_doc("Item", item.track_type)
				doc.append("finish_goods", {
					"finish_goods": item.track_type,
					"qty": item.width * item.qty,
					"uom": item_doc.stock_uom
				})


	def before_submit(self):
		try:
			doc = self
			print(self.bom_item, "this is self")
			cur_setting = frappe.get_doc("Curtain Management Settings")
			bom_item = []
			for item in doc.items:

				for row in cur_setting.item_map_track:
					print (item.get(row.item_key), "this is item", row.item_key)
					if not item.get(row.item_key):
						continue
					existing_item = next((d for d in bom_item if d.get("item_code") == item.get(row.item_key)), None)
					if existing_item:
						existing_item["qty"] += item.get(f"{row.item_key}_qty")
					else:
						bom_item.append({"item_code": item.get(row.item_key), "qty": item.get(f"{row.item_key}_qty")})
					
			doc.bom_item = []
			print(bom_item, "this is bom item")
			for item in bom_item:
				doc.append("bom_item", {
					"item_code": item.get("item_code"),
					"qty": item.get("qty")
				})
			doc.db_update()
			
		except Exception as e:
			print(e)
			frappe.log_error(frappe.get_traceback(), "Error in before_submit of Track")
			frappe.throw("Error in before_submit of Track")


		
		
		
