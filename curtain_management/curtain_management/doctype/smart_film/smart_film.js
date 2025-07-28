// Copyright (c) 2025, Jatin Sarna and contributors
// For license information, please see license.txt

frappe.ui.form.on("Smart Film", {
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
    refresh: async function(frm) {
       
        if (frm.doc.docstatus == 1 && !frm.doc.quotation) {
            frm.add_custom_button(__('Create Quotation'), async () => {
            
                let quotation_res = await frappe.call({
                    method: "curtain_management.curtain_management.doctype.curtain_roll.curtain_roll.create_quotation",
                    args: {
                        doc: frm.doc
                    }
                })
                if (quotation_res.message.status == "success") {
                    
                    let d = new frappe.ui.Dialog({
                        title: __("Quotation Created"),
                        fields: [
                            {
                                fieldname: 'message',
                                fieldtype: 'HTML',
                                options: __(`<p>Quotation ${quotation_res.message.quotation} has been created successfully</p>`)
                            }
                        ],
                        primary_action_label: __('Open Quotation'),
                        primary_action: () => {
                            frappe.set_route("Form", "Quotation", quotation_res.message.quotation)
                            d.hide();
                        },
                        secondary_action_label: __('Close'),
                        secondary_action: () => {
                            d.hide();
                        }
                    })
                
                    d.show();
                }
            });
            frm.change_custom_button_type('Create Quotation', null, 'primary');
        }

        if (frm.doc.docstatus === 1) {
            frm.add_custom_button(__('Create BOM'), async function() {
                
                await frappe.call({
                    method: "curtain_management.integration.sales.quotation.create_bom",
                    args: {
                        production_order: frm.doc.name,
                        production_doctype:  frm.doc.doctype
                    }
                })
            });

            
            frm.add_custom_button(__('Create Cash Challan'), async () => {
                console.log("Click")
                let df = new frappe.ui.Dialog({
                title: __('Select Production Order Doctype'),
                fields: [
                    {
                        label: __('Source Warehouse'),
                        fieldname: 'source_warehouse',
                        fieldtype: 'Link',
                        options: "Warehouse",
                        reqd: 1
                    }
                    
                ],
                primary_action_label: __('Create Cash Challan'),
                primary_action: async function(values) {

                    df.hide();
                    let res = await frappe.call({
                        method: "curtain_management.curtain_management.doctype.curtain_roll.curtain_roll.create_cash_challan", 
                        args: {
                            production_order_type: frm.doc.doctype,
                            production_order: frm.doc.name,
                            source_warehouse:values.source_warehouse
                        }
                    });

                    if (res.message.status === "success") {
                        let d = new frappe.ui.Dialog({
                            title: __("Cash Challan Created"),
                            fields: [
                                {
                                    fieldname: 'message',
                                    fieldtype: 'HTML',
                                    options: __(`<p>Cash Challan <b>${res.message.name}</b> has been created successfully.</p>`)
                                }
                            ],
                            primary_action_label: __('Open Challan'),
                            primary_action: () => {
                                frappe.set_route("Form", "Cash Challan", res.message.name);
                                d.hide();
                            },
                            secondary_action_label: __('Close'),
                            secondary_action: () => {
                                d.hide();
                            }
                        });
                        d.show();
                    } else {
                        frappe.msgprint(__('Failed to create Cash Challan: ') + res.message);
                    }
                }
            })
            df.show()
            });

               
        }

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
    async customer(frm){
        let customer = await frappe.db.get_doc("Customer", frm.doc.customer)
        frm.set_value('address', customer.customer_primary_address)

    }
});
