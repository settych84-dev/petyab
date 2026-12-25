package main

// دستور سرور برای تأیید دستی شماره‌ی یک حساب (مثلاً مدیر سایت، وقتی پیامک هنوز وصل نیست):
//   ./pocketbase verify-phone 09121234567
// اگر حساب هنوز نیست ساخته می‌شود. با --set-password رمز حساب از ورودی پرسیده و عوض می‌شود.
// فقط کسی که به سرور دسترسی دارد می‌تواند این را اجرا کند.

import (
	"bufio"
	"fmt"
	"os"
	"strings"

	"github.com/pocketbase/pocketbase"
	"github.com/pocketbase/pocketbase/core"
	"github.com/spf13/cobra"
)

func registerVerifyPhoneCmd(app *pocketbase.PocketBase) {
	var setPassword bool
	cmd := &cobra.Command{
		Use:   "verify-phone [phone]",
		Short: "تأیید دستی شماره‌ی موبایل یک حساب",
		Args:  cobra.ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			if err := app.Bootstrap(); err != nil {
				return err
			}
			phone := normalizePhone(args[0])
			if !iranMobile.MatchString(phone) {
				return fmt.Errorf("شماره درست نیست: %s", phone)
			}
			user, _ := app.FindFirstRecordByData("users", "phone", phone)
			if user == nil {
				users, err := app.FindCollectionByNameOrId("users")
				if err != nil {
					return err
				}
				user = core.NewRecord(users)
				user.Set("phone", phone)
				user.SetEmail(phone + "@phone.petyab.local")
				user.SetRandomPassword()
				user.SetVerified(true)
			}
			if setPassword {
				// رمز از ورودی خوانده می‌شود (نه از خط فرمان) تا در تاریخچه‌ی دستورها نماند
				fmt.Print("رمز جدید (حداقل ۸ حرف) را بنویس و Enter بزن: ")
				line, _ := bufio.NewReader(os.Stdin).ReadString('\n')
				pw := strings.TrimSpace(line)
				if len([]rune(pw)) < pwMinLen {
					return fmt.Errorf("رمز باید حداقل ۸ حرف باشد")
				}
				user.SetPassword(pw)
				user.RefreshTokenKey()
			}
			user.Set("phone_verified", true)
			if err := app.Save(user); err != nil {
				return err
			}
			if err := syncAdmin(app, user, phone); err != nil {
				return err
			}
			fmt.Printf("شماره‌ی %s تأیید شد (مدیر: %v)\n", phone, user.GetBool("is_admin"))
			return nil
		},
	}
	cmd.Flags().BoolVar(&setPassword, "set-password", false, "رمز حساب را هم تعیین کن")
	app.RootCmd.AddCommand(cmd)
}
