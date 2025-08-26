// Copyright (c) 2025, Jatin Sarna and contributors
// For license information, please see license.txt

frappe.ui.form.on("Shutter", {
	async validate(frm) {
    let total_srmtr = 0;
    frm.doc.finish_goods = [];
    let finish_goods_row = await frappe.db.get_doc('Curtain Management Settings');
    console.log(finish_goods_row.curtain_roll_finish_goods)
    let itemQtyMap = {};

    let calculation_type = frm.doc.item_calculations === "Line Item Wise" ? "Line Item Wise" : "Product Wise";

    if (calculation_type === "Line Item Wise") {
        // LINE ITEM WISE LOGIC
        for (let item of frm.doc.items) {
            let sq_mtr = 0;

            // Apply 2SQ MTR Rule
            if (frm.doc.shutter_calculation === "2SQ MTR Rule" && (item.width * item.height) < 20000) {
                sq_mtr = 20000;
            }

            let area = ((sq_mtr || (item.width * item.height)) / 100) / 100;

            let row = frm.add_child('finish_goods');
            row.finish_goods = "Shutter PCS";  // Replace with item-specific if needed
            row.qty = item.qty;
            let descParts = [
                `Shutter - Type: ${item.type || ""}`,
                `Size: H${item.height}CM W${item.width}CM`
            ];
            if (item.remote) descParts.push(`${item.remote}: ${item.remote_qty || ""}`);
            if (item.motor) descParts.push(`${item.motor}: ${item.motor_qty || ""}`);
            row.description = descParts.join(", ");
            row.amount = ((area * item.qty) * item.per_square_meter_rate) + (item.remote_rate * item.remote_qty) + (item.motor_rate * item.motor_qty);
            // Use real area (not 2SQ) for total
            total_srmtr += (item.width * item.height / 100) * item.qty / 100;

        }

    } else {
        // PRODUCT WISE LOGIC
        for (let finish_goods of finish_goods_row.shutter_finish_goods) {
            let row = frm.add_child('finish_goods');
            row.finish_goods = finish_goods.item_code;

            let total = 0;

            for (let item of frm.doc.items) {
                let sq_mtr = 0;

                if (frm.doc.shutter_calculation === "2SQ MTR Rule" && (item.width * item.height) < 20000) {
                    sq_mtr = 20000;
                }

                let area = ((sq_mtr || (item.width * item.height)) / 100) / 100;

                total += area * item.qty;
                total_srmtr += (item.width * item.height / 100) * item.qty / 100;

                if (item.remote) itemQtyMap[item.remote] = (itemQtyMap[item.remote] || 0) + flt(item.remote_qty);
                if (item.motor) itemQtyMap[item.motor] = (itemQtyMap[item.motor] || 0) + flt(item.motor_qty);
            }

            row.qty = total;
        }
    }

    // Add remote/motor items if setting is enabled

    if (frm.doc.item_calculations === "Product Wise") {
        for (let item_code in itemQtyMap) {
            let row = frm.add_child("finish_goods");
            row.finish_goods = item_code;
            row.qty = itemQtyMap[item_code];
        }
    }

    frm.doc.total_square_meter = total_srmtr;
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
      } ,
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
frappe.ui.form.on("Shutter Item", {
	async width(frm, ctd,cdn){
        const row = locals[ctd][cdn]
        await calculate_row(row, frm);
	},
    async qty(frm, ctd,cdn){
        const row = locals[ctd][cdn]
        await calculate_row(row, frm);
	},
    async height(frm, ctd,cdn){
        const row = locals[ctd][cdn]
        await calculate_row(row, frm);
	},
    async slat_size(frm, ctd,cdn){
        const row = locals[ctd][cdn]
        await calculate_row(row, frm);
	},
    async slat_weight(frm, ctd,cdn){
        const row = locals[ctd][cdn]
        await calculate_row(row, frm);
    },
  async type(frm,cdt,cdn){
    
    const row = locals[cdt][cdn]
        
    let grid_row = frm.fields_dict.items.grid.grid_rows_by_docname[row.name];
    if (grid_row) {
        if (row.type == "Remote" || row.type == "Switch" || row.type == "Receiver") {
            grid_row.toggle_editable("motor_qty", true);
            grid_row.toggle_editable("remote_qty", true);
            grid_row.toggle_editable("motor", true);
            grid_row.toggle_editable("remote", true);

            
            row.motor_qty = row.qty;
            row.remote_qty = row.qty;
            console.log("Remote or Switch or Receiver selected, motor_qty and remote_qty set to qty", row.qty);
            
        }
        else{
          
          grid_row.toggle_editable("remote_qty", false);
          grid_row.toggle_editable("motor_qty", false);
          grid_row.toggle_editable("remote", false);
          grid_row.toggle_editable("motor", false);
          console.log("Other type selected, motor_qty and remote_qty set to 0");
          
          row.motor_qty = 0;
          row.remote_qty = 0;
        }
      }
    await calculate_row_for_type(row, frm);
  }
   
});

async function calculate_row(row, frm) {
    row.box_size = getValueByHeight(row.height);
    row.box_width = row.width - 1;
    row.box_qty = (row.box_width/100)*row.qty;
    row.slats_pcs = Math.round((row.height / row.slat_size-2)*row.qty);
    row.slats_width = row.width - 8;
    row.gc_qty = 2*row.qty;
    row.gc_height = row.height - row.box_size;
    row.oct_qty = (row.width - 9)*row.qty;
    row.shutter_pipe_qty = row.oct_qty/100
    row.box = row.box_size ? `Box ${row.box_size} CM` : "";
    row.box_cover = row.box_size ? `Box Cover ${row.box_size}` : "";
    row.slats_qty = (row.slats_pcs * row.slats_width) / 100;
    row.last_slat_qty = ((row.width) * row.qty) / 100;
    row.slat_lock_qty = row.slats_pcs % 2 === 0 ? row.slats_pcs : row.slats_pcs + 1;
    row.channel_qty = row.gc_qty * row.gc_height/100; 
    row.channel_base_qty = row.qty * 1;
    row.channel_brush_qty = row.gc_height * (4 * row.qty) / 100;
    row.pipe_lock_qty = Math.round((row.width / 50) + row.qty);
    row.last_slat_brush_qty = (row.width * row.qty) / 100;
    row.box_cover_qty = row.qty
    row.shutter_weight = ((row.width * row.height / 10000) * row.slat_weight)* row.qty;
    await calculate_row_for_type(row, frm); 

    frm.refresh_field('items');

}
function getValueByHeight(height) {
    if (height < 120) {
      return 15;
    } else if (height >= 120 && height <= 159) {
      return 16.5;
    } else if (height >= 160 && height <= 204) {
      return 18;
    } else if (height >= 205 && height <= 259) {
      return 20.5;
    } else if (height >= 260 && height <= 314) {
      return 25;
    } else if (height >= 315 && height <= 374) {
      return 30;
    } else if (height >= 375 && height <= 429) {
      return 35;
    } else {
      return 0;
    }
  }
  async function calculate_row_for_type(row, frm) {

    row.bracket_of_pipe_qty = 0;
    row.cylinder_adjustable_6cm_qty = 0;
    row.bearing_big_6cm_qty = 0;
    row.machine_tape_shutter_qty = 0;
    row.base_tape_shutter_qty  = 0;
    row.tape_shutter_qty = 0;
    row.cylinder_square_plastic_qty = 0;
    row.handle_machine_qty = 0;
    row.handle_shutter_qty = 0;
    row.handle_clip_shutter_qty = 0;
    row.stopper_shutter_qty = 0;
    row.bearing_big_42mm_qty = 0;
    row.manual_cylinder_qty = 0;
    row.motor_qty = 0;
    row.remote_qty = 0;

  
    if (row.type == "Remote" || row.type == "Switch" || row.type == "Receiver") {
      row.bracket_of_pipe_qty = row.qty;
      row.cylinder_adjustable_6cm_qty = row.qty;
      row.bearing_big_6cm_qty = row.qty;
      row.motor_qty = row.qty;
      row.remote_qty = 1;
    }
    else if (row.type == "Tape"){
      row.machine_tape_shutter_qty = row.qty;
      row.base_tape_shutter_qty  = row.qty;
      row.tape_shutter_qty = row.qty;
      row.stopper_shutter_qty = row.qty * 2;
      row.bearing_big_42mm_qty = row.qty;
      row.manual_cylinder_qty = row.qty;

      
    }
    else if(row.type == "Handle"){
    row.cylinder_square_plastic_qty = row.qty;
    row.handle_machine_qty = row.qty;
    row.handle_shutter_qty = row.qty;
    row.handle_clip_shutter_qty = row.qty;
    row.stopper_shutter_qty = row.qty * 2;
    row.bearing_big_42mm_qty = row.qty;
    row.manual_cylinder_qty = row.qty;
    }
    
    frm.refresh_field('items');
  }