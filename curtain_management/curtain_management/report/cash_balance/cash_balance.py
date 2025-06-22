# Copyright (c) 2025, Jatin Sarna and contributors
# For license information, please see license.txt

import frappe
from frappe.utils import flt, getdate

def execute(filters=None):
    if not filters:
        filters = {}

    from_date = filters.get("from_date")
    to_date = filters.get("to_date")
    customer = filters.get("customer")

    conditions = ""
    if from_date:
        conditions += f" AND date >= '{from_date}'"
    if to_date:
        conditions += f" AND date <= '{to_date}'"
    if customer:
        conditions += f" AND customer = '{customer}'"

    data = frappe.db.sql(f"""
        SELECT 
            customer,
            SUM(cash_challan_total) AS total_cash_challan,
            SUM(cash_received) AS amount_received,
            SUM(cash_challan_receipt_total) AS total_challan_receipt,
            SUM(cash_paid) AS amount_paid,
            SUM(cash_challan_total) - SUM(cash_received) AS balance_to_receive,
            SUM(cash_challan_receipt_total) - SUM(cash_paid) AS balance_to_pay,
            (SUM(cash_challan_total) - SUM(cash_received)) - 
            (SUM(cash_challan_receipt_total) - SUM(cash_paid)) AS final_balance
        FROM (
            -- Cash Challan
            SELECT
                customer,
                SUM(total_amount) AS cash_challan_total,
                0 AS cash_received,
                0 AS cash_challan_receipt_total,
                0 AS cash_paid
            FROM `tabCash Challan`
            WHERE docstatus = 1 {conditions}
            GROUP BY customer

            UNION ALL

            -- Cash Entry - Receive
            SELECT
                customer,
                0,
                SUM(total_cash_received),
                0,
                0
            FROM `tabCash Entry`
            WHERE docstatus = 1 AND type = 'Receive' {conditions}
            GROUP BY customer

            UNION ALL

            -- Cash Challan Receipt
            SELECT
                customer,
                0,
                0,
                SUM(total_amount),
                0
            FROM `tabCash Challan Receipt`
            WHERE docstatus = 1 {conditions}
            GROUP BY customer

            UNION ALL

            -- Cash Entry - Pay
            SELECT
                customer,
                0,
                0,
                0,
                SUM(total_cash_paid)
            FROM `tabCash Entry`
            WHERE docstatus = 1 AND type = 'Pay' {conditions}
            GROUP BY customer
        ) AS merged_data
        GROUP BY customer
    """, as_dict=True)

    columns = [
        {"label": "Customer", "fieldname": "customer", "fieldtype": "Link", "options": "Customer", "width": 200},
        {"label": "Total Cash Challan", "fieldname": "total_cash_challan", "fieldtype": "Currency", "width": 200},
        {"label": "Amount Received", "fieldname": "amount_received", "fieldtype": "Currency", "width": 120},
        {"label": "Balance to Receive", "fieldname": "balance_to_receive", "fieldtype": "Currency", "width": 120},
        {"label": "Total Cash Challan Receipt", "fieldname": "total_challan_receipt", "fieldtype": "Currency", "width": 150},
        {"label": "Amount Paid", "fieldname": "amount_paid", "fieldtype": "Currency", "width": 120},
       
        {"label": "Balance to Pay", "fieldname": "balance_to_pay", "fieldtype": "Currency", "width": 120},
        {"label": "Final Balance", "fieldname": "final_balance", "fieldtype": "Currency", "width": 100},
    ]

    return columns, data