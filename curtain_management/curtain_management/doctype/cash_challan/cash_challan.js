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
        frm.add_custom_button(__('Get Production Items'), function() {
			// Step 1: Ask the user to select the production order doctype
			let d = new frappe.ui.Dialog({
				title: __('Select Production Order Doctype'),
				fields: [
					{
						label: __('Production Order Type'),
						fieldname: 'production_doctype',
						fieldtype: 'Select',
                        // TODO: Add additional doctypes as needed
						options: ['Curtain Roll', 'Track Curtain'], // add additional doctypes as needed
						reqd: 1
					}
				],
				primary_action_label: __('Select'),
				primary_action: function(values) {
					d.hide();
					let selected_doctype = values.production_doctype;
					
					// Step 2: Open the MultiSelectDialog for the selected doctype
					new frappe.ui.form.MultiSelectDialog({
						doctype: selected_doctype,
						target: frm,
						setters: {
							// Add any additional filter fields if needed
                            customer: frm.doc.customer,
						},
						add_filters_group: 1,
						date_field: "date", // adjust this if your date field is named differently
                        child_fieldname: "items", // child table fieldname, whose records will be shown &amp; can be filtered
                        child_columns: ["item_code", "qty"],
						get_query() {
							return {
								filters: { docstatus: ['!=', 2] }
							};
						},
						action(selections, args) {
							console.log('Selected items:', selections);
                            console.log(args);
							// Process the selected items (e.g., add them to the Cash Challan)
						}
					});
				}
			});
			d.show();
		});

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