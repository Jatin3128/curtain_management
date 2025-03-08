// Copyright (c) 2025, Jatin Sarna and contributors
// For license information, please see license.txt

frappe.ui.form.on("Cash Challan", {
	onload: async function(frm) {
        frm.set_query("address", function() {
            return {
                filters: {
                    "link_name": frm.doc.customer,
                    "link_doctype": "Customer"
                }
            };
        }
        );
    },
    async customer(frm){
        let customer = await frappe.db.get_doc("Customer", frm.doc.customer)
        frm.set_value('address', customer.customer_primary_address)
        
    },
    async address(frm){
        address_doc = await frappe.call({
            method: "curtain_management.curtain_management.doctype.curtain_roll.curtain_roll.get_address",
            args: {
                address: frm.doc.address
            }
        });
        frm.set_value('display_address', address_doc.message)
        
    },
    validate(frm) {
        frm.doc.total_amount = 0;
        frm.doc.items.forEach((item) => {
            frm.doc.total_amount += item.amount
        })
        frm.refresh_field("total_amount");
    },
    async refresh(frm){
        if(frm.doc.company !=""){
            const company = frappe.defaults.get_user_default("Company")
            frm.set_value("company", company)
        }
    },
    on_submit(frm){
        frappe.show_alert({
            "message":__('Stock Entry Successfully Submitted'),
            "indicator":'green'
        }, 5)
    }
});
frappe.ui.form.on("Cash Challan Item", {

    rate(frm, cdt, cdn) {
        let row = frappe.get_doc(cdt, cdn);
        row.amount = row.rate * row.qty
        frm.refresh_field("items");
        frm.doc.total_amount = 0;
        frm.doc.items.forEach((item) => {
            frm.doc.total_amount += item.amount
        })
        frm.refresh_field("total_amount");
    },
    items_remove(frm, cdt, cdn) {
        frm.doc.total_amount = 0;
        frm.doc.items.forEach((item) => {
            frm.doc.total_amount += item.amount
        })
        frm.refresh_field("total_amount");
    },
    qty(frm, cdt, cdn) {
        let row = frappe.get_doc(cdt, cdn);
        row.amount = row.rate * row.qty
        frm.refresh_field("items");
        frm.doc.total_amount = 0;
        frm.doc.items.forEach((item) => {
            frm.doc.total_amount += item.amount
        })
        frm.refresh_field("total_amount");
    },
    items_add(frm, cdt, cdn) {
        let row = frappe.get_doc(cdt, cdn);
        if(frm.doc.source_warehouse){
            row.source_warehouse = frm.doc.source_warehouse
        }
        frm.refresh_field("items");
        
        
    }

});