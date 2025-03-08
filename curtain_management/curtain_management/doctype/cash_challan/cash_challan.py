# Copyright (c) 2025, Jatin Sarna and contributors
# For license information, please see license.txt

import frappe
from frappe.model.document import Document
from frappe import _


class CashChallan(Document):
	def before_submit(self):
		self.make_stock_entry()
	
		
	def make_stock_entry(self):
		try:
			stock_entry = frappe.new_doc("Stock Entry")
			stock_entry.stock_entry_type = "Material Issue"
			stock_entry.posting_date = self.date
			stock_entry.company = self.company
			stock_entry.items = []
			for item in self.items:
				stock_entry.append("items", {
					"item_code": item.item_code,
					"party_type": "Customer",
					"party_name": self.customer,
					"qty": item.qty,
					"uom": item.uom,
					"s_warehouse": item.source_warehouse,
					"basic_rate": item.rate
				})
			stock_entry.save(ignore_permissions=True)
			stock_entry.submit()
			self.stock_entry = stock_entry.name
			
			
		except Exception as e:
			print(e)
			frappe.throw(str(e))