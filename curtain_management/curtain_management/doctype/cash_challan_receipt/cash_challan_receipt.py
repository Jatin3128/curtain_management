# Copyright (c) 2025, Jatin Sarna and contributors
# For license information, please see license.txt

import frappe
from frappe import _
from frappe.model.document import Document


class CashChallanReceipt(Document):
	def before_submit(self):
		if self.update_stock:
			self.make_stock_entry()
	
	def on_cancel(self):
		try:
			print("Cancelling Stock Entry")
			if self.stock_entry:
				stock_entry = frappe.get_doc("Stock Entry", self.stock_entry)
				if stock_entry.docstatus == 1:
					stock_entry.cancel()
					print("Stock Entry cancelled")
				else:
					frappe.throw(_("Stock Entry {0} is already cancelled").format(self.stock_entry))
			else:
				frappe.throw(_("No Stock Entry found for this Cash Challan Receipt"))
		except Exception as e:
			frappe.throw(_("Error cancelling Stock Entry: {0}").format(str(e)))


	def make_stock_entry(self):
		try:
			stock_entry = frappe.new_doc("Stock Entry")
			stock_entry.stock_entry_type = "Material Receipt"
			stock_entry.posting_date = self.date
			stock_entry.company = self.company
			stock_entry.items = []
			for item in self.items:
				stock_entry.append("items", {
					"item_code": item.item_code,
					"party_type": "Supplier",
					"party_name": self.supplier,
					"qty": item.qty,
					"uom": item.uom,
					"t_warehouse": item.target_warehouse,
					"basic_rate": item.rate
				})
			stock_entry.save(ignore_permissions=True)
			stock_entry.submit()
			self.stock_entry = stock_entry.name
			
			
		except Exception as e:
			print(e)
			frappe.throw(str(e))