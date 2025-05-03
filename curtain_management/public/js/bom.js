frappe.ui.form.on('BOM', {
    refresh(frm){
        if(frm.doc.docstatus == 1 && !frm.doc.custom_cash_challan){
            frm.add_custom_button(__('Create Cash Chanllan'), function() {
               
                let d =  frappe.msgprint({
                    title: __('Notification'),
                    message: __('Please Confirm to create Cash Chanllan'),
                    indicator: 'green',
                    primary_action_label: __('Create'),
                    primary_action: {
                        action(values) {
                            console.log(values);
                            frappe.call({
                                method: 'curtain_management.curtain_management.integration.bom.create_cash_challan',
                                args: {
                                    docname: frm.doc.name
                                },
                                callback: function(r) {
                                    if (r.message) {
                                        d.hide();

                                        frappe.show_alert({
                                            message: __('Cash Chanllan Created'),
                                            indicator: 'green'
                                        });
                                    }
                                }
                            })
                            
                        }
                    }
                   
                });

                d.show();
            });
        }
    }
})