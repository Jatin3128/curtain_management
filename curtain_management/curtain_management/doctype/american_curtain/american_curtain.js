// Copyright (c) 2025, Jatin Sarna and contributors
// For license information, please see license.txt

frappe.ui.form.on("American Curtain", {
    async  refresh(frm){
        if (frm.doc.docstatus == 1 && !frm.doc.quotation) {
            frm.add_custom_button(__('Create Quotation'), async () => {
            
                let quotation_res = await frappe.call({
                    method: "curtain_management.curtain_management.doctype.american_curtain.american_curtain.create_quotation",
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

	validate: async function (frm) {
        // Ensure calculations run when form loads
        calculate_totals(frm);
        console.log(frm.doc.finish_goods)
        
        // Clear existing finish goods rows
        frm.doc.finish_goods = [];
            let finish_goods_row = await frappe.db.get_doc('Curtain Management Settings');
            console.log(finish_goods_row.american_curtain_finish_goods)
            for(let finish_goods of finish_goods_row.american_curtain_finish_goods){
                let row = frm.add_child('finish_goods');
                row.finish_goods = finish_goods.item_code;
                if(finish_goods.item_code=="Fabric"){
                    row.qty = frm.doc.total_fabric;
                }else if(finish_goods.item_code=="Sheer"){
                    row.qty = frm.doc.total_sheer;
                }
            
           
        }
        if(!frm.doc.full_address){
            address_doc = await frappe.call({
                method: "curtain_management.curtain_management.doctype.curtain_roll.curtain_roll.get_address",
                args: {
                    address: frm.doc.address
                }
            });
            frm.set_value('full_address', address_doc.message)
        }
    },
    async address(frm){
        address_doc = await frappe.call({
            method: "curtain_management.curtain_management.doctype.curtain_roll.curtain_roll.get_address",
            args: {
                address: frm.doc.address
            }
        });
        frm.set_value('full_address', address_doc.message)
        
    },
    async customer(frm){
        let customer = await frappe.db.get_doc("Customer", frm.doc.customer)
        frm.set_value('address', customer.customer_primary_address)
        
    }
});
frappe.ui.form.on("American Curtain Item", {
	width: function (frm, cdt, cdn) {
       let row = locals[cdt][cdn];
        calculate_fabric_parts(row);
        calculateSheerParts(row);
        calculateFabricQty(row);
        calculateSheerQty(row);
    },
    height: function (frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        calculate_fabric_parts(row);
        calculateSheerParts(row);
        calculateFabricQty(row);
        calculateSheerQty(row);
    },
    qty: function (frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        calculate_fabric_parts(row);
        calculateSheerParts(row);
        calculateFabricQty(row);
        calculateSheerQty(row);
    },
    fabric_fullness: function (frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        calculate_fabric_parts(row);
        calculateSheerParts(row);
        calculateFabricQty(row);
        calculateSheerQty(row);
    },
    sheer_fullness: function (frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        calculate_fabric_parts(row);
        calculateSheerParts(row);
        calculateFabricQty(row);
        calculateSheerQty(row);
    },
    sheer_roll_width: function (frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        calculate_fabric_parts(row);
        calculateSheerParts(row);
        calculateFabricQty(row);
        calculateSheerQty(row);
    },
    fabric_roll_width: function (frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        calculate_fabric_parts(row);
        calculateSheerParts(row);
        calculateFabricQty(row);
        calculateSheerQty(row);
    }
});




// Function to calculate row-wise values
function calculate_fabric_parts(row) {

    if (!row.width || !row.fabric_fullness || !row.fabric_roll_width) {
        return ""; // Return empty string if any required value is missing
    }

    row.fabric_parts = Math.round(((row.width * row.fabric_fullness) / row.fabric_roll_width)/100)
    // Round to the nearest whole number
    cur_frm.refresh_field("items");
}

function calculateSheerParts(row) {
    if (!row.width || !row.sheer_fullness || !row.sheer_roll_width) {
        return "";
    }

    row.sheer_parts = Math.round(((row.width * row.sheer_fullness) / row.sheer_roll_width)/100)
    
    cur_frm.refresh_field("items");
}

// Function to calculate Fabric Quantity
function calculateFabricQty(row) {
    
    if (!row.height || !row.fabric_parts || !row.qty) {
        return "";
    }

    row.fabric_qty =(((row.height + 30) / 100) * row.fabric_parts) * row.qty
    cur_frm.refresh_field("items"); // No rounding as per formula
}

// Function to calculate Sheer Quantity
function calculateSheerQty(row) {
    
    if (!row.height || !row.sheer_parts || !row.qty) {
        return "";
    }

    row.sheer_qty = (((row.height + 30) / 100) * row.sheer_parts) * row.qty
    cur_frm.refresh_field("items");
    
}

// // Function to calculate totals across all rows
function calculate_totals(cur_frm) {
    let total_fabric_qty = 0;
    let total_sheer_qty = 0;
    let total_pieces = 0;
    let total_track = 0;

    for (let row of cur_frm.doc.items){
        total_fabric_qty += row.fabric_qty || 0;
        total_sheer_qty += row.sheer_qty || 0;
        total_pieces += row.qty || 0;
        total_track += row.width || 0;
    }

    cur_frm.set_value("total_fabric", total_fabric_qty);
    cur_frm.set_value("total_sheer", total_sheer_qty);
    cur_frm.set_value("pieces", total_pieces);
    cur_frm.set_value("total_track", (total_track/100));
}