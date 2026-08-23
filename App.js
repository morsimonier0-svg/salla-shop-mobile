import React, { useState, useEffect } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import AsyncStorage from "@react-native-async-storage/async-storage";

const products = [
  { id: "1", name: "سكر 1 كجم", price: 35, desc: "سكر أبيض معبأ" },
  { id: "2", name: "أرز 1 كجم", price: 40, desc: "أرز أبيض" },
  { id: "3", name: "مكرونة 400 جم", price: 18, desc: "مكرونة متنوعة" },
  { id: "4", name: "صابون يدين", price: 55, desc: "صابون سائل لليدين" },
  { id: "5", name: "مسحوق غسيل", price: 85, desc: "مسحوق غسيل منزلي" },
];

export default function App() {
  const [screen, setScreen] = useState("home");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    deliveryTime: "",
  });

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const savedOrders = await AsyncStorage.getItem("salla_orders");

      if (savedOrders) {
        const parsedOrders = JSON.parse(savedOrders);

        // الطلبات القديمة التي تم إنشاؤها قبل إضافة حالة التسليم
        // سيتم اعتبارها "جاري التجهيز"
        const updatedOrders = parsedOrders.map((order) => ({
          ...order,
          status: order.status || "جاري التجهيز",
        }));

        setOrders(updatedOrders);
      }
    } catch (error) {
      console.log("خطأ في تحميل الطلبات", error);
    }
  };

  const filteredProducts = products.filter((item) =>
    item.name.includes(search)
  );

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );

  const cartCount = cart.reduce(
    (sum, item) => sum + item.qty,
    0
  );

  const addToCart = (product) => {
    setCart((oldCart) => {
      const found = oldCart.find(
        (item) => item.id === product.id
      );

      if (found) {
        return oldCart.map((item) =>
          item.id === product.id
            ? { ...item, qty: item.qty + 1 }
            : item
        );
      }

      return [...oldCart, { ...product, qty: 1 }];
    });
  };

  const changeQuantity = (id, amount) => {
    setCart((oldCart) =>
      oldCart
        .map((item) =>
          item.id === id
            ? { ...item, qty: item.qty + amount }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const confirmOrder = async () => {
    if (
      !form.name ||
      !form.phone ||
      !form.address ||
      !form.deliveryTime
    ) {
      Alert.alert(
        "بيانات ناقصة",
        "اكتب الاسم والموبايل والعنوان وساعة التسليم"
      );
      return;
    }

    if (cart.length === 0) {
      Alert.alert("السلة فارغة", "أضف منتجًا أولًا");
      return;
    }

    const newOrder = {
      id: Date.now().toString(),
      date: new Date().toLocaleString("ar-EG"),
      customer: form.name,
      phone: form.phone,
      address: form.address,
      deliveryTime: form.deliveryTime,
      items: [...cart],
      total: total,

      // الحالة الجديدة للطلب
      status: "جاري التجهيز",
    };

    const updatedOrders = [...orders, newOrder];

    try {
      await AsyncStorage.setItem(
        "salla_orders",
        JSON.stringify(updatedOrders)
      );

      setOrders(updatedOrders);
      setCart([]);

      Alert.alert(
        "تم الطلب بنجاح",
        "تم تسجيل الطلب بنجاح",
        [
          {
            text: "عرض طلباتي",
            onPress: () => setScreen("orders"),
          },
        ]
      );
    } catch (error) {
      Alert.alert(
        "خطأ",
        "لم يتم حفظ الطلب، حاول مرة أخرى"
      );
    }
  };

  // ==================================================
  // تغيير حالة الطلب إلى "تم تسليم الطلب"
  // ==================================================

  const markOrderAsDelivered = async (orderId) => {
    Alert.alert(
      "تأكيد التسليم",
      "هل تم تسليم هذا الطلب بالفعل؟",
      [
        {
          text: "إلغاء",
          style: "cancel",
        },
        {
          text: "نعم، تم التسليم",
          onPress: async () => {
            try {
              const updatedOrders = orders.map((order) =>
                order.id === orderId
                  ? {
                      ...order,
                      status: "تم تسليم الطلب",
                      deliveredDate: new Date().toLocaleString("ar-EG"),
                    }
                  : order
              );

              await AsyncStorage.setItem(
                "salla_orders",
                JSON.stringify(updatedOrders)
              );

              setOrders(updatedOrders);

              Alert.alert(
                "تم",
                "تم تسجيل الطلب كمُسلَّم بنجاح"
              );
            } catch (error) {
              Alert.alert(
                "خطأ",
                "لم يتم تحديث حالة الطلب"
              );
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />

      {/* الهيدر */}
      <View style={styles.header}>
        <Text style={styles.logo}>سلة شوب 🛍️</Text>

        <TouchableOpacity onPress={() => setScreen("cart")}>
          <Text style={styles.cartText}>
            السلة ({cartCount})
          </Text>
        </TouchableOpacity>
      </View>

      {/* ================= الرئيسية ================= */}

      {screen === "home" && (
        <View style={styles.flex}>
          <Text style={styles.hero}>
            كل احتياجاتك في مكان واحد
          </Text>

          <TextInput
            style={styles.search}
            placeholder="ابحث عن منتج..."
            value={search}
            onChangeText={setSearch}
          />

          <FlatList
            data={filteredProducts}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <View style={styles.card}>
                <View style={styles.pic}>
                  <Text style={styles.picText}>🛍️</Text>
                </View>

                <Text style={styles.name}>
                  {item.name}
                </Text>

                <Text style={styles.desc}>
                  {item.desc}
                </Text>

                <Text style={styles.price}>
                  {item.price} ج.م
                </Text>

                <TouchableOpacity
                  style={styles.button}
                  onPress={() => addToCart(item)}
                >
                  <Text style={styles.buttonText}>
                    أضف للسلة
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          />
        </View>
      )}

      {/* ================= السلة ================= */}

      {screen === "cart" && (
        <ScrollView contentContainerStyle={styles.pad}>
          <Text style={styles.title}>
            سلة المشتريات
          </Text>

          {cart.length === 0 && (
            <Text style={styles.empty}>
              السلة فارغة
            </Text>
          )}

          {cart.map((item) => (
            <View style={styles.row} key={item.id}>
              <Text>{item.name}</Text>

              <View style={styles.qty}>
                <TouchableOpacity
                  onPress={() =>
                    changeQuantity(item.id, -1)
                  }
                >
                  <Text style={styles.qtyText}>
                    −
                  </Text>
                </TouchableOpacity>

                <Text>{item.qty}</Text>

                <TouchableOpacity
                  onPress={() =>
                    changeQuantity(item.id, 1)
                  }
                >
                  <Text style={styles.qtyText}>
                    +
                  </Text>
                </TouchableOpacity>
              </View>

              <Text>
                {item.price * item.qty} ج.م
              </Text>
            </View>
          ))}

          <Text style={styles.total}>
            الإجمالي: {total} ج.م
          </Text>

          {cart.length > 0 && (
            <TouchableOpacity
              style={styles.button}
              onPress={() => setScreen("checkout")}
            >
              <Text style={styles.buttonText}>
                إتمام الطلب
              </Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      )}

      {/* ================= بيانات العميل ================= */}

      {screen === "checkout" && (
        <ScrollView contentContainerStyle={styles.pad}>
          <Text style={styles.title}>
            بيانات العميل
          </Text>

          <TextInput
            style={styles.input}
            placeholder="الاسم"
            value={form.name}
            onChangeText={(value) =>
              setForm({
                ...form,
                name: value,
              })
            }
          />

          <TextInput
            style={styles.input}
            placeholder="رقم الموبايل"
            keyboardType="phone-pad"
            value={form.phone}
            onChangeText={(value) =>
              setForm({
                ...form,
                phone: value,
              })
            }
          />

          <TextInput
            style={styles.input}
            placeholder="العنوان بالتفصيل"
            multiline
            value={form.address}
            onChangeText={(value) =>
              setForm({
                ...form,
                address: value,
              })
            }
          />

          <TextInput
            style={styles.input}
            placeholder="ساعة التسليم مثال: 5:00 مساءً"
            value={form.deliveryTime}
            onChangeText={(value) =>
              setForm({
                ...form,
                deliveryTime: value,
              })
            }
          />

          <Text style={styles.note}>
            الدفع: عند الاستلام
          </Text>

          <Text style={styles.total}>
            إجمالي الطلب: {total} ج.م
          </Text>

          <TouchableOpacity
            style={styles.button}
            onPress={confirmOrder}
          >
            <Text style={styles.buttonText}>
              تأكيد الطلب
            </Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* ================= الطلبات ================= */}

      {screen === "orders" && (
        <ScrollView contentContainerStyle={styles.pad}>
          <Text style={styles.title}>
            طلباتي
          </Text>

          {orders.length === 0 ? (
            <Text style={styles.empty}>
              لا توجد طلبات حتى الآن
            </Text>
          ) : (
            orders
              .slice()
              .reverse()
              .map((order, index) => (
                <View
                  key={order.id}
                  style={styles.orderCard}
                >
                  <Text style={styles.orderTitle}>
                    طلب رقم {orders.length - index}
                  </Text>

                  {/* حالة الطلب */}
                  <View
                    style={[
                      styles.statusBox,
                      order.status ===
                        "تم تسليم الطلب"
                        ? styles.deliveredBox
                        : styles.pendingBox,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        order.status ===
                          "تم تسليم الطلب"
                          ? styles.deliveredText
                          : styles.pendingText,
                      ]}
                    >
                      {order.status ||
                        "جاري التجهيز"}
                    </Text>
                  </View>

                  <Text>
                    العميل: {order.customer}
                  </Text>

                  <Text>
                    الموبايل: {order.phone}
                  </Text>

                  <Text>
                    العنوان: {order.address}
                  </Text>

                  <Text>
                    ساعة التسليم:{" "}
                    {order.deliveryTime}
                  </Text>

                  <Text>
                    تاريخ الطلب: {order.date}
                  </Text>

                  {/* تاريخ التسليم */}
                  {order.deliveredDate && (
                    <Text style={styles.deliveredDate}>
                      تاريخ التسليم:{" "}
                      {order.deliveredDate}
                    </Text>
                  )}

                  <Text style={styles.orderTotal}>
                    الإجمالي: {order.total} ج.م
                  </Text>

                  <Text
                    style={styles.orderProducts}
                  >
                    المنتجات:
                  </Text>

                  {order.items.map((item) => (
                    <Text key={item.id}>
                      • {item.name} × {item.qty}
                    </Text>
                  ))}

                  {/* زر التسليم */}
                  {order.status !==
                    "تم تسليم الطلب" && (
                    <TouchableOpacity
                      style={styles.deliveryButton}
                      onPress={() =>
                        markOrderAsDelivered(
                          order.id
                        )
                      }
                    >
                      <Text
                        style={
                          styles.deliveryButtonText
                        }
                      >
                        تم تسليم الطلب
                      </Text>
                    </TouchableOpacity>
                  )}

                  {/* بعد التسليم */}
                  {order.status ===
                    "تم تسليم الطلب" && (
                    <View
                      style={
                        styles.deliveredButton
                      }
                    >
                      <Text
                        style={
                          styles.deliveredButtonText
                        }
                      >
                        ✓ تم تسليم الطلب
                      </Text>
                    </View>
                  )}
                </View>
              ))
          )}
        </ScrollView>
      )}

      {/* ================= شريط التنقل ================= */}

      <View style={styles.nav}>
        <TouchableOpacity
          onPress={() => setScreen("home")}
        >
          <Text>الرئيسية</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setScreen("cart")}
        >
          <Text>السلة</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setScreen("orders")}
        >
          <Text>طلباتي</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

/* ================= التنسيقات ================= */

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#fff",
  },

  flex: {
    flex: 1,
  },

  header: {
    height: 64,
    paddingHorizontal: 18,
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderColor: "#eee",
  },

  logo: {
    fontSize: 23,
    fontWeight: "800",
  },

  cartText: {
    fontSize: 16,
  },

  hero: {
    fontSize: 22,
    fontWeight: "800",
    textAlign: "right",
    padding: 16,
  },

  search: {
    margin: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    textAlign: "right",
  },

  list: {
    padding: 12,
  },

  card: {
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
  },

  pic: {
    height: 90,
    borderRadius: 12,
    backgroundColor: "#f4f4f4",
    justifyContent: "center",
    alignItems: "center",
  },

  picText: {
    fontSize: 35,
  },

  name: {
    fontSize: 17,
    fontWeight: "700",
    textAlign: "right",
    marginTop: 8,
  },

  desc: {
    color: "#777",
    textAlign: "right",
    marginTop: 4,
  },

  price: {
    fontSize: 18,
    fontWeight: "800",
    textAlign: "right",
    marginVertical: 7,
  },

  button: {
    backgroundColor: "#111",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 8,
  },

  buttonText: {
    color: "#fff",
    fontWeight: "700",
  },

  pad: {
    padding: 16,
  },

  title: {
    fontSize: 25,
    fontWeight: "800",
    textAlign: "right",
    marginBottom: 18,
  },

  row: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderColor: "#eee",
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
  },

  qty: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },

  qtyText: {
    fontSize: 20,
    fontWeight: "700",
  },

  total: {
    fontSize: 20,
    fontWeight: "800",
    textAlign: "right",
    marginVertical: 20,
  },

  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    textAlign: "right",
  },

  note: {
    padding: 14,
    backgroundColor: "#f5f5f5",
    borderRadius: 12,
    textAlign: "right",
  },

  empty: {
    textAlign: "center",
    marginTop: 30,
    color: "#777",
  },

  orderCard: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
  },

  orderTitle: {
    fontSize: 20,
    fontWeight: "800",
    textAlign: "right",
    marginBottom: 10,
  },

  orderTotal: {
    fontSize: 18,
    fontWeight: "800",
    textAlign: "right",
    marginTop: 10,
  },

  orderProducts: {
    fontWeight: "700",
    marginTop: 10,
    textAlign: "right",
  },

  /* حالة الطلب */

  statusBox: {
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
    alignItems: "center",
  },

  pendingBox: {
    backgroundColor: "#fff3cd",
  },

  deliveredBox: {
    backgroundColor: "#d4edda",
  },

  statusText: {
    fontSize: 16,
    fontWeight: "800",
  },

  pendingText: {
    color: "#856404",
  },

  deliveredText: {
    color: "#155724",
  },

  /* زر تم التسليم */

  deliveryButton: {
    backgroundColor: "#198754",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 15,
  },

  deliveryButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
  },

  /* شكل الطلب بعد التسليم */

  deliveredButton: {
    backgroundColor: "#d4edda",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 15,
  },

  deliveredButtonText: {
    color: "#155724",
    fontSize: 16,
    fontWeight: "800",
  },

  deliveredDate: {
    color: "#198754",
    fontWeight: "700",
    marginTop: 5,
  },

  nav: {
    height: 60,
    borderTopWidth: 1,
    borderColor: "#eee",
    flexDirection: "row-reverse",
    justifyContent: "space-around",
    alignItems: "center",
  },
});