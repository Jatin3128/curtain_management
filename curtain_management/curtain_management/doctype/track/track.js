// Copyright (c) 2025, Jatin Sarna and contributors
// For license information, please see license.txt

frappe.ui.form.on("Track", {
    refresh: async function(frm) {
        if (frm.doc.docstatus == 1 && !frm.doc.quotation) {
            frm.add_custom_button(__('Create Quotation'), async () => {
            
                let quotation_res = await frappe.call({
                    method: "curtain_management.curtain_management.doctype.track.track.create_quotation",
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
	before_save(frm) {
        total_track = 0;
        frm.doc.items.forEach(item => {
            total_track += item.width*item.qty;
        });
        frm.set_value('total_track', total_track/100);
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
frappe.ui.form.on("Track Item", {
	async width(frm, ctd,cdn){
        let row = locals[ctd][cdn];
        let settings = await frappe.db.get_doc("Curtain Management Settings");
        await row_calculate(row, frm, settings.item_map_track_type);
	},
    async track_type(frm, ctd,cdn){
        let row = locals[ctd][cdn];
        let settings = await frappe.db.get_doc("Curtain Management Settings");
        
        
        await accessories_setup(row, frm, settings.track_line_items);
        await row_calculate(row, frm, settings.item_map_track_type);
        
    },
    tape(frm, ctd,cdn){
        let row = locals[ctd][cdn];
        row.wave_tape = calculateWaveTape(row.width, row.tape);
        frm.refresh_field('items');
    },
    async open_from(frm, ctd,cdn){
        let row = locals[ctd][cdn];
        let settings = await frappe.db.get_doc("Curtain Management Settings");
        await row_calculate(row, frm, settings.item_map_track_type);
    },
    async qty(frm, ctd,cdn){
        let row = locals[ctd][cdn];
        let settings = await frappe.db.get_doc("Curtain Management Settings");
        await row_calculate(row, frm, settings.item_map_track_type);
	},
    async fabric_tape(frm, ctd,cdn){
        let row = locals[ctd][cdn];
        let settings = await frappe.db.get_doc("Curtain Management Settings");
        await row_calculate(row, frm, settings.item_map_track_type);
    }
});


async function row_calculate(row, frm, item_map) {
    for (let item of item_map) {
        if (item.item_code == row.track_type) {

            // ------------ GLYDEA AMERICAN (Glydea 7 Mtr) ------------
            if (item.item_key == "glydea_american") {
                row.track_qty = (row.width - 14) * row.qty;
                row.runner_qty = Math.round(row.width / 100 * 10) * row.qty;
                row.belt_qty = (((row.width * 2) + 20) / 100) * row.qty;
                row.overlap_qty = row.qty;
                row.plastic_baser_qty = (row.open_from == "Middle") ? row.qty * 2 : row.qty;
                row.motor_base_qty = row.qty;
                row.corner_qty = Math.round(row.width / 65) * row.qty;
                row.corner_lock_qty = 2 * row.qty; // 2 PCs per track as per new spec
                frm.refresh_field('items');
                return;
            }

            // ------------ GLYDEA WAVE (Glydea 7 Mtr) ------------
            if (item.item_key == "glydea_wave") {
                row.track_qty = (row.width - 14) * row.qty;
                row.runner_qty = (row.width / 100) * row.qty;
                row.belt_qty = (((row.width * 2) + 20) / 100) * row.qty;
                row.overlap_qty = row.qty;
                row.plastic_baser_qty = (row.open_from == "Middle") ? row.qty * 2 : row.qty;
                row.motor_base_qty = row.qty;
                row.corner_qty = Math.round(row.width / 65) * row.qty;
                row.corner_lock_qty = 2 * row.qty;
               
                frm.refresh_field('items');
                return;
            }

            // ------------ MANUAL AMERICAN (Track Manual 6 Mtr) ------------
            if (item.item_key == "manual_american") {
                row.track_qty = (row.width) * row.qty;
                row.runner_qty = Math.round(row.width / 100 * 10) * row.qty;
              
                row.corner_qty = Math.round(row.width / 65) * row.qty;
                row.corner_lock_qty = 2 * row.qty;
                frm.refresh_field('items');
                return;
            }

            // ------------ MANUAL WAVE (Track Manual 6 Mtr) ------------
            if (item.item_key == "manual_wave") {
                row.track_qty = (row.width) * row.qty;
                row.runner_qty = (row.width / 100) * row.qty;
                row.corner_qty = Math.round(row.width / 65) * row.qty;
                row.corner_lock_qty = 2 * row.qty;
                // Wave specific tape logic (add if required)
                frm.refresh_field('items');
                return;
            }

            // ------------ FOREST MOTORIZED AMERICAN (Motorized Track Forest 6 Mtr) ------------
            if (item.item_key == "forest_motorized_american") {
                row.track_qty = (row.width - 11) * row.qty;
                row.runner_qty = Math.round(row.width / 100 * 10) * row.qty;
                row.belt_qty = ((row.width / 100) * 2.2) * row.qty;
                row.overlap_qty = row.qty;
              
                row.motor_base_qty = row.qty;
                row.corner_qty = Math.round(row.width / 65) * row.qty;
                row.underlap_qty = (row.open_from == "Middle") ? row.qty : 0;
                row.motor_base_forest_qty = row.qty;
                row.overlap_connector_forest_qty =  (row.open_from == "Middle") ? row.qty * 2 : row.qty;        
                
                frm.refresh_field('items');
                return;
            }

            // ------------ FOREST MOTORIZED WAVE (Motorized Track Forest 6 Mtr) ------------
            if (item.item_key == "forest_motorized_wave") {
                row.track_qty = (row.width - 11) * row.qty;
                row.runner_qty = (row.width / 100) * row.qty;
                row.belt_qty = ((row.width / 100) * 2.2) * row.qty;
                row.overlap_qty = row.qty;
                row.underlap_qty = (row.open_from == "Middle") ? row.qty : 0;
                row.motor_base_qty = row.qty;
                row.corner_qty = Math.round(row.width / 65) * row.qty;
                row.motor_base_forest_qty = row.qty;
                row.overlap_connector_forest_qty =  (row.open_from == "Middle") ? row.qty * 2 : row.qty;      
                
                frm.refresh_field('items');
                return;
            }

            // ------------ FOREST MANUAL AMERICAN (Manual Track Forest 6 Mtr) ------------
            if (item.item_key == "forest_manual_american") {
                row.track_qty = row.width * row.qty;
                row.runner_qty = Math.round(row.width / 100 * 10) * row.qty;
                row.track_jointer_forest_qty = (row.width > 470) ? row.qty : 0;
                row.endcap_manual_track_forest_qty = row.qty*2;
                row.underlap_qty = (row.open_from == "Middle") ? row.qty : 0;
                row.overlap_qty = (row.open_from != "Middle") ? row.qty : 0;
                row.corner_qty = Math.round(row.width / 65) * row.qty;
                frm.refresh_field('items');
                return;
            }

            // ------------ FOREST MANUAL WAVE (Manual Track Forest 6 Mtr) ------------
            if (item.item_key == "forest_manual_wave") {
                row.track_qty = row.width * row.qty;
                // If your spec requires a fixed runner count (e.g. 18 runners/m), set here; default to 18 for new file
                row.runner_qty = Math.round((row.width / 100) * 18 * row.qty);
                row.track_jointer_forest_qty = (row.width > 470) ? row.qty : 0;
                row.endcap_manual_track_forest_qty = row.qty*2;
                row.underlap_qty = (row.open_from == "Middle") ? row.qty : 0;
                row.overlap_qty = (row.open_from != "Middle") ? row.qty : 0;
                row.corner_qty = Math.round(row.width / 65) * row.qty;
                frm.refresh_field('items');
                return;
            }
        }
    }
}


function calculateWaveTape(width, tape) {
    // Itape tape is "Wide Tape 14 cm" or "Small Tape 14 cm", multiply width/100 widthy 2.6; otherwise widthy 2.25, rounded to 1 track_typeecimal
    let value = (tape === "14" || tape === "14") ? (width / 100 * 2.6) : (width / 100 * 2.25);
    return Math.round(value * 10) / 10;
}

async function accessories_setup(row, frm, item_map) {
    for (let item of item_map) {
        if (item.item_code == row.track_type) {
            row.track = item.track;
            row.runner = item.runner;
            row.belt = item.belt;
            row.overlap = item.overlap;
            row.plastic_baser = item.plastic_baser;
            row.motor_base = item.motor_base;
            row.corner = item.corner;
            row.corner_lock = item.corner_lock;
            row.fabric_tape = item.fabric_tape;
            row.underlap = item.underlap;
            row.motor_base_return_forest = item.motor_base_return_forest;
            row.track_jointer_forest = item.track_jointer_forest;
            row.endcap_manual_track_forest = item.endcap_manual_track_forest;
        }
    }
    frm.refresh_field('items');
}