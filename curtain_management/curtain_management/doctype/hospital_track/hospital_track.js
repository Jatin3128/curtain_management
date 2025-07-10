// Copyright (c) 2025, Jatin Sarna and contributors
// For license information, please see license.txt

frappe.ui.form.on("Hospital Track", {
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
        
    },
	refresh(frm) {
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
                title: __('Select Warehouse'),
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
    async item_calculations(frm){
        
        if (frm.doc.items && frm.doc.items.length > 0) {
            for (let row of frm.doc.items) {
                console.log("inside the line item wise ")
                if (frm.doc.item_calculations == "Line Item Wise") {
                    row.teesh_qty = (row.teesh_pcs * row.height_teesh / 100)* row.qty;
                    row.extra_teesh_qty = 0;
                    
                }
                if (frm.doc.item_calculations == "Product Wise") {
                    if (row.height_teesh <= 100) {
                        row.teesh_qty = ((row.teesh_pcs * row.height_teesh) / 100) * row.qty;
                        row.extra_teesh_qty = 0;
                    } else {
                        row.extra_teesh = row.teesh
                        row.teesh_qty = (row.teesh_pcs) * row.qty;
                        row.extra_teesh_qty = ((((row.height_teesh - 100) * row.teesh_pcs) / 100) * row.qty);
                    }
                }
            }
            frm.refresh_field('items');
        }
    }
});
frappe.ui.form.on("Hospital Track Item", {
	async items_add(frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        if (row){
            curtain_management = await frappe.db.get_doc("Curtain Management Settings");
            let item_map = curtain_management.item_map_hospital_track || [];
            if (item_map.length > 0) {
                await accessories_setup(row, frm, item_map);
            } else {
                frappe.msgprint(__("Please configure the item map in Curtain Management Settings."));
            }
        }
    },
    type: async function(frm, cdt, cdn){
        let row = frappe.get_doc(cdt, cdn);
        calculate_accessories(frm , cdt, cdn);
        console.log(row.name)
        let grid_row = frm.fields_dict.items.grid.grid_rows_by_docname[row.name];
        if (grid_row) {
            if (row.type.toLowerCase() == "hospital curtain") {
                row.fabric = "Hospital Fabric Light Beige"
                grid_row.toggle_editable("teesh_pcs", false);
                grid_row.toggle_reqd("teesh_pcs", false);
                grid_row.toggle_editable("height_teesh", false);
                grid_row.toggle_reqd("height_teesh", false);
                if (frm.doc.item_calculations == "Line Item Wise") {
                    grid_row.toggle_editable("track_rate", false);
                    grid_row.toggle_reqd("track_rate", false);
                    grid_row.toggle_editable("fabric_rate", true);
                    grid_row.toggle_reqd("fabric_rate", true);

                }

                row.teesh_pcs = 0;
                row.height_teesh = 0;
                row.runner_qty = 0;
                row.extra_teesh_qty = 0;
                row.track_rate = 0;
                
                

            }
            else if (row.type.toLowerCase() == "hospital curtain with track") {
                row.fabric = "Hospital Fabric Light Beige"
                grid_row.toggle_editable("teesh_pcs", true);
                grid_row.toggle_reqd("teesh_pcs", true);
                grid_row.toggle_editable("height_teesh", true);
                grid_row.toggle_reqd("height_teesh", true);
                if (frm.doc.item_calculations == "Line Item Wise") {
                    grid_row.toggle_editable("track_rate", true);
                    grid_row.toggle_reqd("track_rate", true);
                    grid_row.toggle_editable("fabric_rate", true);
                    grid_row.toggle_reqd("fabric_rate", true);
                }
                
                
            }else  {
                row.fabric = ""
                grid_row.toggle_editable("teesh_pcs", true);
                grid_row.toggle_reqd("teesh_pcs", true);
                grid_row.toggle_editable("height_teesh", true);
                grid_row.toggle_reqd("height_teesh", true);
                if (frm.doc.item_calculations == "Line Item Wise") {
                    grid_row.toggle_editable("track_rate", true);
                    grid_row.toggle_reqd("track_rate", true);
                    grid_row.toggle_editable("fabric_rate", false);
                    grid_row.toggle_reqd("fabric_rate", false);
                }
                

                
            }
            grid_row.refresh();  
        } 
    

    },
    async width_right(frm, cdt, cdn) {
        await calculate_accessories(frm, cdt, cdn);
    },
    async width_left(frm, cdt, cdn) {
        await calculate_accessories(frm, cdt, cdn);
    },
    async width_middle(frm, cdt, cdn) {
        await calculate_accessories(frm, cdt, cdn);
    },
    async teesh_pcs(frm, cdt, cdn) {
        await calculate_accessories(frm, cdt, cdn);
    },
    async height_teesh(frm, cdt, cdn) {
        await calculate_accessories(frm, cdt, cdn);
    },
    async qty(frm, cdt, cdn) {
        await calculate_accessories(frm, cdt, cdn);
    },
    async fabric_rate(frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        row.fabric_amount = row.fabric_qty*row.fabric_rate
        if (row.type && row.type.toLowerCase() == "hospital curtain") {
            row.track_rate = 0;
            row.track_amount = 0;
        } else {
            row.track_amount = row.hospital_track_qty*row.track_rate;
        }
        frm.refresh_field('items');
    },
    async track_rate(frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        row.track_amount = row.hospital_track_qty*row.track_rate;
        if (row.type && row.type.toLowerCase() == "hospital track") {
            row.fabric_rate = 0;
            row.fabric_amount = 0;
        } else {
            row.fabric_amount = row.fabric_qty*row.fabric_rate;
        }
        frm.refresh_field('items');
    },
    
    async extra_teesh_pcs_qty(frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        if (row.extra_teesh_qty > 0) {
            row.extra_teesh_pcs_amount = row.extra_teesh_pcs_qty * row.extra_teesh_pcs_rate;
        } else {
            row.extra_teesh_pcs_amount = 0;
        }
        frm.refresh_field('items');
        await calculate_accessories(frm, cdt, cdn);
    },
    async extra_teesh_pcs_rate(frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        if (row.extra_teesh_pcs_qty > 0) {
            row.extra_teesh_pcs_amount = row.extra_teesh_pcs_qty * row.extra_teesh_pcs_rate;
        } else {
            row.extra_teesh_pcs_amount = 0;
        }
        frm.refresh_field('items');
    }
});

async function accessories_setup(row, frm, item_map) {
    for (let item of item_map) {
        if(item.item_key == "hospital_track_jointer"){continue;}
            let key = item.item_key;
            row[key] = item.item_code;
        }
    frm.refresh_field('items');
}

async function calculate_accessories(frm, cdt, cdn) {
    let row = locals[cdt][cdn];
    let type = row.type ? row.type.toLowerCase() : "";

    // Calculate width sum in cm
    let row_width = (row.width_right || 0) + (row.width_left || 0) + (row.width_middle || 0);

    // Reset all calculated fields first
    row.runner_qty = 0;
    row.hospital_track_qty = 0;
    row.teesh_neck_qty = 0;
    row.teesh_screws_qty = 0;
    row.fabric_qty = 0;
    row.ring_qty = 0;
    row.hospital_track_locks_qty = 0;
    row.flange_qty = 0;
    row.teesh_qty = 0;
    row.extra_teesh_qty = 0;

    if (type == "hospital curtain") {
        // Only fabric and ring
        row.fabric_qty = ((row_width + (row_width * 0.20)) / 100)*row.qty; // 20% extra
        row.ring_qty = Math.ceil(row_width / 15)*row.qty; // 15 cm per ring
    } else if (type == "hospital track") {
        // All except fabric and ring
        row.runner_qty = Math.round(((row_width / 100) * 10)*row.qty); // 10 runners per meter
        row.hospital_track_qty = ((row_width / 100)*row.qty); // 1 track per meter
        row.teesh_neck_qty = (row.teesh_pcs)*row.qty + (row.extra_teesh_pcs_qty || 0);
        row.teesh_screws_qty = (row.teesh_pcs)*row.qty + (row.extra_teesh_pcs_qty || 0);
        row.hospital_track_locks_qty = (2*row.qty);
        row.flange_qty = (row.teesh_pcs)*row.qty + (row.extra_teesh_pcs_qty || 0);
        if(frm.doc.item_calculations == "Product Wise"){
                if (row.height_teesh <= 100) {
                row.teesh_qty = (((row.teesh_pcs * row.height_teesh) / 100) * row.qty) + (row.extra_teesh_pcs_qty || 0);
                } else {
                row.teesh_qty = (row.teesh_pcs) * row.qty + (row.extra_teesh_pcs_qty || 0);
                row.extra_teesh = row.teesh;
                row.extra_teesh_qty = ((((row.height_teesh - 100) * row.teesh_pcs) / 100) * row.qty);
                }
        }
        else {
            row.teesh_qty = (((row.teesh_pcs * row.height_teesh) / 100) * row.qty) + (row.extra_teesh_pcs_qty || 0);

        }
    } else if (type == "hospital curtain with track") {
        // All accessories including fabric and ring
        row.runner_qty = Math.round(((row_width / 100) * 10)*row.qty);
        row.hospital_track_qty = ((row_width / 100)*row.qty);
        row.teesh_neck_qty = ((row.teesh_pcs)*row.qty) + (row.extra_teesh_pcs_qty || 0);
        row.teesh_screws_qty = ((row.teesh_pcs)*row.qty) + (row.extra_teesh_pcs_qty || 0);
        row.fabric_qty = ((row_width + (row_width * 0.20)) / 100)*row.qty;
        row.ring_qty = Math.ceil((row_width / 15)*row.qty);
        row.hospital_track_locks_qty = (2*row.qty);
        row.flange_qty = ((row.teesh_pcs)*row.qty) + (row.extra_teesh_pcs_qty || 0);
        if(frm.doc.item_calculations == "Product Wise"){
                if (row.height_teesh <= 100) {
                row.teesh_qty = (((row.teesh_pcs * row.height_teesh) / 100)*row.qty) + (row.extra_teesh_pcs_qty || 0);
            } else {
                row.teesh_qty = ((row.teesh_pcs) * row.qty) + (row.extra_teesh_pcs_qty || 0);
                row.extra_teesh = row.teesh;
                row.extra_teesh_qty = ((((row.height_teesh - 100) * row.teesh_pcs) / 100)*row.qty);
            }
        }
        else {
            row.teesh_qty = (((row.teesh_pcs * row.height_teesh) / 100) * row.qty) + (row.extra_teesh_pcs_qty || 0);
        }
    }
    if(row.width_middle && row.width_left && row.width_right){
	            row.shape = "U"
    }
    else if(row.width_middle && row.width_left){
        row.shape = "L"
    }
    else if(row.width_middle && row.width_right){
        row.shape = "_I"
    }
    else{
        row.shape = "__"
    }


    frm.refresh_field('items');
}