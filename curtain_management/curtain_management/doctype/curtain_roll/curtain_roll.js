// Copyright (c) 2025, Jatin Sarna and contributors
// For license information, please see license.txt

frappe.ui.form.on("Curtain Roll", {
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
                    frm.doc.quotation = quotation_res.message.quotation
                    frm.save('Update');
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
        
        frm.set_df_property('full_address', 'options', address_doc.message)
        
    }

});
frappe.ui.form.on("Curtain Roll Item", {
    items_add: async function(frm, cdt, cdn){
        let row = frappe.get_doc(cdt, cdn);
        console.log("frm.doc.type_of_curtain")
        row.type = frm.doc.type_of_curtain
        frm.refresh_field("items")
        console.log(frm.doc.type_of_curtain)
        let settings = await frappe.db.get_doc("Curtain Management Settings");
        let item_map = settings.item_map_curtain_roll;

        function getItemCode(field_name) {
            let item = item_map.find(i => i.item_key === field_name);
            return item ? item.item_code : "";
    }
       
        row.double_sided_tape = getItemCode("double_sided_tape")
        row.tube = getItemCode("tube")
        row.bottom = getItemCode("bottom")
        row.fabric = getItemCode("fabric")
        row.bottom_lock = getItemCode("bottom_lock")
        row.macroni_pipe = getItemCode("macroni_pipe")
        row.tape = getItemCode("tape")
        console.log("item_map", item_map)
        frm.refresh_field("items")
    },
    type: async function(frm, cdt, cdn){
        let row = frappe.get_doc(cdt, cdn);
        calculate_accessories(row, frm)

        let grid_row = frm.fields_dict.items.grid.grid_rows_by_docname[row.name];
        if (grid_row) {
            if (row.type === "Manual") {
                console.log("manual");
                grid_row.toggle_editable("remote", false);
                grid_row.toggle_reqd("remote", false);
                grid_row.toggle_editable("motor", false);
                grid_row.toggle_reqd("motor", false);
                grid_row.toggle_editable("chain", true);
                grid_row.toggle_reqd("chain", true);
                row.remote = ""
                row.motor = ""
                
                if(row.height){
                    console.log("height", row.height)
                    row.chain_qty = row.height <=250 ? ((row.height*row.qty - 50)*2): ((row.height*row.qty - 70)*2)
                    console.log("chain_qty", row.chain_qty)
                    frm.refresh_field("items")
                }else{
                    row.type = ""
                    frm.refresh_field("items")
                    frappe.throw("Please enter height")
                }

            } else if (row.type === "Motorized") {
                row.chain = ""
                console.log("motorized");
                grid_row.toggle_editable("remote", true);
                grid_row.toggle_reqd("remote", true);
                grid_row.toggle_editable("motor", true);
                grid_row.toggle_reqd("motor", true);
                grid_row.toggle_editable("chain", false);
                grid_row.toggle_reqd("chain", false);
            }
            grid_row.refresh();  
        } else {
            console.log("Grid row not found for", row.name);
        }
    

    },
    width: async function(frm, cdt, cdn){
        let row = frappe.get_doc(cdt, cdn);
        calculate_accessories(row, frm)
    },
    height: async function(frm, cdt, cdn){
        let row = frappe.get_doc(cdt, cdn);
        calculate_accessories(row, frm)
    },
    qty: async function(frm, cdt, cdn){
        let row = frappe.get_doc(cdt, cdn);
        calculate_accessories(row, frm)
    }

});

function calculate_accessories(row, frm){
    if( row.type === "Manual"){
        
        if(((row.width*row.height/100)*row.qty)/100 > 4){
            row.pipe="Pipe 45"
            row.machine = "Machine 45"
            row.chain_qty = row.height <=250 ? (row.height*row.qty - 50)*2: (row.height*row.qty - 70)*2
            frm.refresh_field("items")
        }
        else if(((row.width*row.height/100)*row.qty)/100  <= 4){
            row.pipe="Pipe 38"
            row.machine = "Machine 38"
            frm.refresh_field("items")
        }
        row.double_sided_tape_qty = 0
        row.tube_qty = flt(row.width*row.qty) - 5
        row.bottom_qty = flt(row.width*row.qty) - 5.5
        row.fabric_qty = flt(row.width*row.qty) - 6
        
    } else if (row.type === "Motorized") {
    
        row.chain_qty = 0
        row.pipe="Pipe 50"
        row.machine = "Machine 50"
        row.double_sided_tape_qty = (row.width/100)*row.qty
        row.tube_qty = flt(row.width*row.qty) - 3
        row.bottom_qty = flt(row.width*row.qty) - 3
        row.fabric_qty = flt(row.width*row.qty) - 3.5
        frm.refresh_field("items")
    }
    else{
        row.pipe=""
        row.machine = ""
        frm.refresh_field("items")
    }
    // for any
    if(row.width && row.qty ){
        row.bottom_lock_qty = row.qty*2
        row.macroni_pipe_qty = (row.width/100)*row.qty
        row.tape_qty = (row.width/100)*row.qty

        frm.refresh_field("items")
    }
}