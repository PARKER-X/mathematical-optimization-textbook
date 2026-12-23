# Decisions

Each one with its reason, and with what would make us change it.

1. **Plans are made inside the web request.** The optimizer gets 10 seconds and then returns the best plan it has, so
   no request can hang. *Change it* when customers need longer solves: then add a job table and a worker.
2. **One application, one database, no other service.** Every further part can fail and must be looked after.
   *Change it* when a measurement shows that one of the two is the limit.
3. **Lengths are whole steps and prices whole cents, everywhere behind the screen.** 1/8 inch and 3.2 mm are exact.
   *Change it* never.
4. **The optimizer's plan is counted again before anybody sees it.** A wrong plan costs the customer a bar.
   *Change it* never.
5. **Passwords and sessions are our own code,** about 100 lines with Python's standard library. *Change it* when a
   customer asks to sign in with the account of their company: then use a provider.
6. **The first customers pay by invoice.** `scripts/mark_paid.py` records it. *Change it* when writing invoices takes
   more than an hour a month: then add a payment provider.
