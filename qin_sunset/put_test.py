import os
import shutil

qin_root = "../dist"
os.system("mvn clean install")
os.makedirs(f"{qin_root}/test", exist_ok=True)
shutil.copytree("./dist", f"{qin_root}/test", dirs_exist_ok=True)
shutil.copy("./setup-test.json", f"{qin_root}/test/setup.json")
shutil.copy("./qinpel.bat", f"{qin_root}/test/qinpel.bat")
shutil.copy("./qinpel.sh", f"{qin_root}/test/qinpel.sh")
