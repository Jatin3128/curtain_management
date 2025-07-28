# Copyright (c) 2025, Jatin Sarna and contributors
# For license information, please see license.txt

import frappe
from frappe.model.document import Document


class HospitalTrack(Document):
	def before_save(self):
		try:
			doc = self
			doc.finish_goods = []
			for item in doc.items:
				width = (item.get('width_left') or 0 )+ (item.get('width_right') or 0 )+ (item.get('width_middle') or 0)
				if doc.item_calculations == "Product Wise":
					existing_item = next((d for d in doc.finish_goods if d.get("finish_goods") == item.type), None)
					if item.extra_teesh and item.get("extra_teesh_qty") > 0:
						# Accumulate extra_teesh qty for each item type
						existing_teesh = next((d for d in doc.finish_goods if d.get("finish_goods") == item.extra_teesh), None)
						if existing_teesh:
							existing_teesh.qty += item.extra_teesh_qty
						else:
							item_doc = frappe.get_doc("Item", item.extra_teesh)
							doc.append("finish_goods", {
								"finish_goods": item.extra_teesh,
								"qty": item.extra_teesh_qty,
								"uom": item_doc.stock_uom
							})
					if item.extra_teesh_pcs and item.get("extra_teesh_pcs_qty"):
						# Accumulate extra_teesh_pcs qty for each item type
						existing_teesh = next((d for d in doc.finish_goods if d.get("finish_goods") == item.extra_teesh_pcs), None)
						if existing_teesh:
							existing_teesh.qty += item.extra_teesh_pcs_qty
						else:
							item_doc = frappe.get_doc("Item", item.extra_teesh_pcs)
							doc.append("finish_goods", {
								"finish_goods": item.extra_teesh_pcs,
								"qty": item.extra_teesh_pcs_qty,
								"uom": item_doc.stock_uom
							})
					if item.type == "Hospital Curtain":
						if existing_item:
							existing_item.qty += (item.fabric_qty * item.qty)
						else:
							item_doc = frappe.get_doc("Item", item.type)
							doc.append("finish_goods", {
								"finish_goods": item.type,
								"qty": (item.fabric_qty * item.qty),
								"uom": item_doc.stock_uom
							})
					else:
						# problem with width calculation
						if existing_item:
							existing_item.qty += (((item.get('width_left') or 0) + (item.get('width_right') or 0) + (item.get('width_middle') or 0)) / 100) * item.qty
						else:
							item_doc = frappe.get_doc("Item", item.type)
							doc.append("finish_goods", {
								"finish_goods": item.type,
								"qty": ((width / 100) * item.qty),
								"uom": item_doc.stock_uom
							})
				elif doc.item_calculations == "Line Item Wise":
					description = ""
					if item.type == "Hospital Curtain":
						description = f"{item.type} - Width {item.fabric_qty} Linear Meter"
					elif item.type == "Hospital Track":
						description = f"{item.type} - Width {width} Linear Meter x Teesh - {item.teesh_pcs} pcs"
					else:
						description = f"{item.type} - Width {width}  Linear Meter x  Teesh - {item.teesh_pcs} pcs"

					doc.append("finish_goods", {
						"finish_goods": f"{item.type} PCS",
						"qty": item.qty,
						"uom": frappe.get_value("Item", f"{item.type} PCS", "stock_uom"),
						"amount": (item.fabric_amount or 0) + (item.track_amount or 0) + (item.extra_teesh_amount or 0),
						"description": description
					})
					if item.extra_teesh_pcs and item.get("extra_teesh_pcs_qty") > 0:
						doc.append("finish_goods", {
							"finish_goods": item.extra_teesh_pcs,
							"qty": item.extra_teesh_pcs_qty,
							"uom": frappe.get_value("Item", item.extra_teesh_pcs, "stock_uom"),
							"amount": item.extra_teesh_pcs_amount,
							"description": f"{item.extra_teesh_pcs} - Teesh - {item.extra_teesh_pcs_qty} pcs"
						})
		except Exception as e:
			frappe.log_error(frappe.get_traceback(), "Error in before_save of HospitalTrack")
			raise e
	def before_submit(self):
		try:
			doc = self
			cur_setting = frappe.get_doc("Curtain Management Settings")
			bom_items = []
			for item in doc.items:
				for row in cur_setting.item_map_hospital_track:
					if not item.get(row.item_key):
						continue
					existing_item = next((d for d in bom_items if d.get("item_code") == item.get(row.item_key) and d.get("finish_good") == item.get("type")), None)
					if existing_item:
						existing_item["qty"] += item.get(f"{row.item_key}_qty") / 100
					else:
						qty = item.get(f"{row.item_key}_qty") / 100 if row.item_key == "track" else item.get(f"{row.item_key}_qty")
						bom_items.append({"finish_good": item.get("type"), "item_code": item.get(row.item_key), "qty": qty})
			doc.bom_items = []
			for item in bom_items:
				if item.get("qty")== 0:continue
				doc.append("bom_items", {
					"finish_good": item.get("finish_good"),
					"item_code": item.get("item_code"),
					"qty": item.get("qty")
				})
			doc.db_update()
			
		except Exception as e:
			frappe.log_error(frappe.get_traceback(), "Error in before_submit of HospitalTrack")