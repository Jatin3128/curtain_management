frappe.ui.form.on('Quotation', {
    refresh: function(frm) {
        if (frm.doc.docstatus == 1 && frm.doc.custom_production_link) {
            frm.add_custom_button(__('Create BOM'), async function() {
                await frappe.call({
                    method: "curtain_management.integration.sales.quotation.create_bom",
                    args: {
                        production_order: frm.doc.custom_production_link,
                        production_doctype: frm.doc.custom_type_of_curtain
                    }
                })
            });
            frm.change_custom_button_type('Create BOM', null, 'primary');
        }
    }
})