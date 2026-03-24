const fs = require('fs');

const rep = (f, from, to) => {
   if (fs.existsSync(f)) {
      let c = fs.readFileSync(f, 'utf-8');
      c = c.split(from).join(to);
      fs.writeFileSync(f, c);
   }
}

rep('app/api/auth/hint/route.ts', 'catch (err: any) {', 'catch {');
rep('app/api/auth/hint/route.ts', 'catch (err) {', 'catch {');

rep('app/api/auth/login/route.ts', 'catch (error: any) {', 'catch {');
rep('app/api/auth/login/route.ts', 'catch (error) {', 'catch {');

rep('app/api/export/excel/route.ts', "const audit = searchParams.get('audit') === 'true';\n", "");

rep('app/api/notifications/notify/route.ts', 'catch (e) {', 'catch {');
rep('app/api/notifications/notify/route.ts', 'catch (err) {', 'catch {');
rep('app/api/notifications/notify/route.ts', 'catch (error: any) {', 'catch {');

rep('app/cr/attendance/[id]/ClientAttendanceSheet.tsx', ', crId', '');

rep('app/cr/export/ClientExport.tsx', "import { useRouter } from 'next/navigation';\n", "");

rep('app/page.tsx', 'catch (err) {', 'catch {');

rep('lib/supabase/server.ts', 'catch (error) {', 'catch {');

let z = fs.readFileSync('components/ui/UploadZone.tsx', 'utf-8');
if (!z.includes('eslint-disable')) {
   fs.writeFileSync('components/ui/UploadZone.tsx', '/* eslint-disable @typescript-eslint/no-explicit-any */\n' + z);
}
