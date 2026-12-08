"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronDown, X, ShoppingCart, LogIn, Menu } from "lucide-react";
import { BsChevronRight } from "react-icons/bs";
import { cn } from "@/lib/utils";
import MobileMenu from "./mobilemenu";
import { useDispatch, useSelector } from "react-redux";
import { toggleCart } from "@/lib/features/slice";
import { useAuth, handleLogout } from "@/providers/auth-provider";
import { useQuery } from "@tanstack/react-query";
import { getCartItems } from "@/services/cart-services";
import { getNavMenu } from "@/services/nav-services";
import Loader from "./loader";
import { usePathname, useRouter } from "next/navigation";
import { fetchBooks } from "@/lib/features/productsSlice";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "./ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
} from "./ui/dropdown-menu";
import { DropdownMenuTrigger } from "@radix-ui/react-dropdown-menu";
import ProductCard from "./product-card";

// ─── Constants ───────────────────────────────────────────────────────────────

const SECONDARY_NAV_LINKS = [
  { name: "About Us", link: "/about" },
  { name: "Software", link: "/software" },
  { name: "Smart Kits Combo", link: "/smart-Kits-combo" },
  { name: "Web Resources", link: "/web-recourse" },
  { name: "Blog", link: "/blog" },
  { name: "Gallery", link: "/gallery" },
  { name: "Contact Us", link: "/contact" },
];

// ✅ FIX: sectionKey added — aria-expanded aur handleNavClick dono simplify hue
const MAIN_NAV_ITEMS = [
  { title: "Home", href: "/" },
  { title: "ATL Products", href: "/atl-packages" },
  { title: "Non ATL Products", hasSubmenu: true, sectionKey: "NON" },
  { title: "Books", hasSubmenu: true, sectionKey: "BOOKS" },
  { title: "Become a Distributor", href: "/become-a-distributor" },
];

const BG_COLORS = [
  "bg-gradient-to-r from-yellow-100 to-yellow-50",
  "bg-gradient-to-r from-pink-100 to-pink-50",
  "bg-gradient-to-r from-blue-100 to-blue-50",
  "bg-gradient-to-r from-green-100 to-green-50",
  "bg-gradient-to-r from-purple-100 to-purple-50",
];

const TITLE_COLORS = [
  "text-yellow-600",
  "text-pink-600",
  "text-blue-600",
  "text-green-600",
  "text-purple-600",
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function Navbar() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activePackage, setActivePackage] = useState(null);
  const [activeSection, setActiveSection] = useState(null);
  const [mobileNav, setMobileNav] = useState(false);

  const { books, booksStatus } = useSelector((state) => state.products);
  const dispatch = useDispatch();
  const { user } = useAuth();
  const isCartOpen = useSelector((state) => state.cart.isCartOpen);
  const pathname = usePathname();
  const router = useRouter();

  // ✅ FIX: queryKey mein isCartOpen hata diya — unnecessary refetch band
  const { data: cartData } = useQuery({
    queryKey: ["cart"],
    queryFn: async () => {
      const { data } = await getCartItems();
      return data;
    },
    enabled: !!user,
    refetchOnWindowFocus: false,
  });

  const { data: packages, isLoading } = useQuery({
    queryKey: ["navMenu"],
    queryFn: async () => {
      const { data } = await getNavMenu();
      return data.packages;
    },
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const totalCartItems = useMemo(
    () => cartData?.reduce((sum, item) => sum + item.quantity, 0) ?? 0,
    [cartData],
  );

  const nonPackages = useMemo(
    () => packages?.filter((pkg) => pkg.package_type === "non-atl") ?? [],
    [packages],
  );

  const booksByCategory = useMemo(() => {
    if (!books?.length) return [];
    const map = {};
    books.forEach((book) => {
      const category = book.category_name || "Uncategorized";
      if (!map[category]) map[category] = [];
      map[category].push(book);
    });
    return Object.entries(map).map(([category, items]) => ({
      id: category,
      title: category,
      categories: items,
    }));
  }, [books]);

  const closeSidebar = useCallback(() => {
    setIsSidebarOpen(false);
    setActiveSection(null);
    setActivePackage(null);
  }, []);

  // ✅ FIX: sectionKey se simplified — no more nested ternaries
  const handleNavClick = useCallback(
    (item) => {
      const listMap = {
        NON: nonPackages,
        BOOKS: booksByCategory,
      };
      const list = listMap[item.sectionKey] ?? [];

      if (activeSection === item.sectionKey) {
        closeSidebar();
      } else {
        setIsSidebarOpen(true);
        setActiveSection(item.sectionKey);
        setActivePackage(list[0] || null);
      }
    },
    [activeSection, nonPackages, booksByCategory, closeSidebar],
  );

  const currentPackages = useMemo(() => {
    if (activeSection === "NON") return nonPackages;
    if (activeSection === "BOOKS") return booksByCategory;
    return [];
  }, [activeSection, nonPackages, booksByCategory]);

  useEffect(() => {
    if (booksStatus === "idle") {
      dispatch(fetchBooks());
    }
  }, [dispatch, booksStatus]);

  useEffect(() => {
    document.body.style.overflow = isSidebarOpen ? "hidden" : "auto";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isSidebarOpen]);

  // ✅ FIX: closeSidebar dependency added
  useEffect(() => {
    closeSidebar();
  }, [pathname, closeSidebar]);

  useEffect(() => {
    if (!isSidebarOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") closeSidebar();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isSidebarOpen, closeSidebar]);

  const handleConversion = useCallback(() => {
    if (typeof gtag_report_conversion === "function") {
      gtag_report_conversion("/login");
    }
    router.push("/login");
  }, [router]);

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <nav
      aria-label="Main navigation"
      className="sticky top-0 nav bg-white z-[500]"
    >
      <div className="bg-header px-4 w-full mx-auto flex justify-between h-full lg:pr-8">
        {/* ── LOGO + HAMBURGER ── */}
        <div
          className="flex shrink-0 items-center bg-white h-full w-full justify-between lg:w-auto lg:pr-[70px] clipPath-logo"
          style={{ clipPath: "polygon(0 0, 100% 0%, 83% 100%, 0% 100%)" }}
        >
          {/* Secondary menu sheet */}
          <Sheet>
            <SheetTrigger asChild>
              <button aria-label="Open secondary menu">
                <Menu size={24} className="text-blue-900" />
              </button>
            </SheetTrigger>
            <SheetTitle className="sr-only">Secondary Navigation</SheetTitle>
            <SheetContent side="left">
              {SECONDARY_NAV_LINKS.map((item) => (
                <SheetTrigger asChild key={item.link}>
                  <Link
                    href={item.link}
                    className="py-4 px-5 text-left font-medium border-b capitalize hover:bg-gray-100 hover:text-blue-900 block"
                    onClick={closeSidebar}
                  >
                    {item.name}
                  </Link>
                </SheetTrigger>
              ))}
            </SheetContent>
          </Sheet>

          {/* Logo */}
          <Link
            href="/"
            className="py-4 pl-0 lg:pl-2"
            aria-label="BDS Education — Home"
          >
            <Image
              src="/images/logo.png"
              width={150}
              height={60}
              alt="BDS Education — Robotics, AI & STEM Lab Provider"
              className="ml-5 bg-white p-2 w-[150px] max-h-[60px] rounded-sm"
              priority
            />
          </Link>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileNav(true)}
            aria-label="Open mobile navigation"
            aria-expanded={mobileNav}
            className="block lg:hidden p-2 text-blue-500 border border-blue-200/20 hover:bg-blue-900 ml-4 rounded"
          >
            {mobileNav ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* ── DESKTOP NAV ── */}
        <div className="hidden lg:flex items-center bg-[#0053a3] relative">
          {MAIN_NAV_ITEMS.map((item) => (
            <div key={item.title} className="relative group">
              {item.href ? (
                <Link
                  href={item.href}
                  onClick={closeSidebar}
                  className="px-4 nav-links py-6 border-b-4 text-white font-semibold border-[#0053a3] flex items-center hover:border-white"
                >
                  {item.title}
                </Link>
              ) : (
                // ✅ FIX: aria-expanded ab sectionKey se — clean aur correct
                <button
                  onClick={() => handleNavClick(item)}
                  aria-expanded={activeSection === item.sectionKey}
                  aria-haspopup="true"
                  className="px-4 nav-links py-6 border-b-4 border-[#0053a3] text-white font-semibold flex items-center hover:border-white"
                >
                  {item.title}
                  <ChevronDown className="ml-1 h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          ))}

          {/* Cart & Auth */}
          <div className="ml-4 flex items-center gap-2">
            {user && (
              <button
                className="relative p-3 text-white"
                onClick={() => dispatch(toggleCart())}
                aria-label={`Shopping cart, ${totalCartItems} items`}
              >
                <ShoppingCart className="w-5 h-5" aria-hidden="true" />
                {totalCartItems > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 w-4 h-4 text-xs flex items-center justify-center rounded-full text-white">
                    {totalCartItems}
                  </span>
                )}
              </button>
            )}

            {user && (
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <button aria-label="User profile menu">
                    <Image
                      src="/user-profile.png"
                      alt="User profile"
                      width={40}
                      height={40}
                      className="rounded-full"
                    />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-40 z-[999]" align="end">
                  <div className="py-2 pl-2">
                    <Link href="/dashboard">Dashboard</Link>
                  </div>
                  <DropdownMenuSeparator />
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-1 bg-transparent text-red-500 border-0 py-2 pl-2"
                  >
                    Logout
                  </button>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {!user && (
              <button
                onClick={handleConversion}
                className="btn flex gap-2 items-center"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>Login</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile menu — conditional render */}
        {mobileNav && (
          <MobileMenu
            setMobileNav={setMobileNav}
            user={user}
            handleConversion={handleConversion}
          />
        )}
      </div>

      {/* ── BACKDROP ── */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-[40] lg:block hidden"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}

      {/* ── MEGA MENU SIDEBAR ── */}
      {isSidebarOpen && (
        <div
          className="hidden lg:flex h-[calc(100vh-91.36px)] overflow-y-auto relative z-[50]"
          role="dialog"
          aria-modal="true"
          aria-label={`${activeSection} products menu`}
        >
          {/* Left panel — category list */}
          <div className="w-[33vw] bg-[#003366] text-white custom-clip overflow-y-auto">
            {isLoading ? (
              <Loader />
            ) : currentPackages.length === 0 ? (
              <p className="p-6 text-center text-white">
                No packages available
              </p>
            ) : (
              currentPackages.map((pkg) => (
                <button
                  key={pkg.id}
                  onClick={() => setActivePackage(pkg)}
                  aria-pressed={activePackage?.id === pkg.id}
                  className={cn(
                    "w-full border-t border-blue-400 capitalize cursor-pointer text-left pl-[100px] pr-[80px] transition duration-300 font-bold text-md py-5 flex hover:bg-[#0d477b] hover:pl-[130px] justify-between items-center",
                    { "bg-blue-500": activePackage?.id === pkg.id },
                  )}
                >
                  {pkg.title}
                  <BsChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ))
            )}
          </div>

          {/* Right panel — product grid */}
          <div className="flex-1 p-8 border-t border-gray-100 overflow-y-auto">
            {isLoading ? (
              <Loader />
            ) : activePackage ? (
              <div
                className={cn(
                  "grid gap-6",
                  activeSection === "BOOKS"
                    ? "lg:grid-cols-2"
                    : "grid-container",
                )}
              >
                {(activeSection === "BOOKS"
                  ? activePackage.categories
                  : activePackage.products
                ).map((cat, index) => {
                  const bgColor = BG_COLORS[index % BG_COLORS.length];
                  const titleColor = TITLE_COLORS[index % TITLE_COLORS.length];
                  const imageUrl =
                    cat.pictures?.length > 0
                      ? `${process.env.NEXT_PUBLIC_BDS_FILE_BASE}${cat.pictures[0]}`
                      : null;

                  return activeSection === "BOOKS" ? (
                    <Link
                      href={`/books/${cat.slug}`}
                      key={cat.id}
                      onClick={closeSidebar}
                    >
                      <div
                        className={`${bgColor} rounded-2xl p-4 shadow-lg hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 cursor-pointer`}
                      >
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex-1">
                            <h3
                              className={`text-lg font-bold ${titleColor} mb-2 leading-snug`}
                            >
                              {cat.title}
                            </h3>
                            <p className="text-sm text-gray-700 line-clamp-3">
                              {cat.description}
                            </p>
                          </div>
                          <div className="flex-shrink-0 w-24 h-36">
                            {imageUrl ? (
                              <Image
                                width={128}
                                height={176}
                                src={imageUrl}
                                alt={`${cat.title} — Educational robotics book by BDS Education`}
                                className="w-full h-full object-contain rounded-lg transition-transform duration-300"
                                loading="lazy"
                                sizes="96px"
                              />
                            ) : (
                              <div className="w-full h-full bg-gray-200 rounded-lg" />
                            )}
                          </div>
                        </div>
                      </div>
                    </Link>
                  ) : (
                    <ProductCard
                      product={cat}
                      type="product"
                      key={cat.id}
                      setIsSidebarOpen={setIsSidebarOpen}
                    />
                  );
                })}
              </div>
            ) : (
              <p className="text-gray-500 text-center mt-12">
                Select a category from the left to view products
              </p>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
