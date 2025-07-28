# Copyright (c) 2025, Jatin Sarna and contributors
# For license information, please see license.txt

import frappe
from frappe.model.document import Document


class SmartFilm(Document):
	def before_save(self):
		# Custom logic before saving the document
		doc = self
		doc.finish_goods = []
		for item in doc.items:
			sq_meter = item.get('width', 0) * item.get('height', 0) / 10000
			if doc.item_calculations == "Product Wise":
				existing_item = next((d for d in doc.finish_goods if d.get("finish_goods") == item.type), None)
				if existing_item:
					existing_item.qty += sq_meter * item.qty
				else:
					item_doc = frappe.get_doc("Item", item.type)
					doc.append("finish_goods", {
						"finish_goods": item.type,
						"qty": sq_meter * item.qty,
						"uom": item_doc.stock_uom
					})
			elif doc.item_calculations == "Line Item Wise":
				doc.append("finish_goods", {
					"finish_goods": item.type,
					"qty": sq_meter * item.qty,
					"uom": item.uom or "Square Meter"
				})
			else:
				frappe.throw(_("Invalid item calculations method: {0}").format(doc.item_calculations))