export function paidStarter(id: string) {
  return {
    id, object:"checkout.session", mode:"payment", livemode:true, payment_status:"paid",
    status:"complete", currency:"usd", amount_subtotal:49700, amount_total:49700,
    metadata:{offer_slug:"wave-starter"}, payment_link:"plink_1UFGD3Ex9w41hLcklxOvUg4f",
    customer_details:{email:"taylor@example.com"},
    line_items:{has_more:false,data:[{quantity:1,price:{id:"price_1UFGCrEx9w41hLckoEbkez4J",
      product:"prod_VFlkieeudAu6TG",currency:"usd",unit_amount:49700}}]},
    payment_intent:{id:"pi_fixture",object:"payment_intent",livemode:true,status:"succeeded",amount_received:49700,
      currency:"usd",latest_charge:{object:"charge",id:"ch_fixture",payment_intent:"pi_fixture",livemode:true,
      paid:true,captured:true,status:"succeeded",currency:"usd",amount:49700,amount_captured:49700,
      disputed:false,refunded:false,amount_refunded:0}}
  };
}
