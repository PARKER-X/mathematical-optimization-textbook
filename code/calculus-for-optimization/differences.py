def steel(x):
    """Square meters of steel for a tank with a square base of side x."""
    return x**2 + 128 / x


exact = 2 * 3 - 128 / 3**2  # the derivative at x = 3
print(f"exact {exact:.10f}")
print("   h      one side     error   both sides     error")
for k in range(1, 14, 2):
    h = 10.0**-k
    one = (steel(3 + h) - steel(3)) / h
    both = (steel(3 + h) - steel(3 - h)) / (2 * h)
    print(f"1e-{k:02} {one:12.7f}  {abs(one - exact):.0e}",
          f"{both:12.7f}  {abs(both - exact):.0e}")
