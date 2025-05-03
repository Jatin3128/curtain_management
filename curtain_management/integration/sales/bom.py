import frappe

@frappe.whitelist()
def create_cash_challan(docname):
    bom = frappe.get_doc("BOM", docname)
    #  create the cash challan from the button
    
    
    

