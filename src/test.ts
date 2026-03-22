import prisma from "./config/database";

async function main() {
    const user = await prisma.user.create({
        data: {
            name: "Ajay",
            email: "ajay@test.com",
            password: "123456",
        },
    });

    console.log(user);
}

main();